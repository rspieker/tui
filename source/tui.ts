import type { Writable } from "node:stream";
import { type BorderStyle, mixed, LU, LR, LD, LL, HU, HR, HD, HL, LV, HV, LH, HH, NN } from "./border";
import { type Layout, type GridTrack } from "./grid";
import { Pane, type PaneMouseEvent } from "./pane";
import { ansi, reset } from "./color";
import { type Input, type MouseEvent } from "./input";

function resolveTrack(tracks: Array<GridTrack>, totalSpace: number): Array<number> {
	const available = totalSpace - (tracks.length + 1); // subtract border overhead
	const pxSum = tracks.reduce((s, t) => s + (t.type === "px" ? t.value : 0), 0);
	const frSum = tracks.reduce((s, t) => s + (t.type === "fr" ? t.value : 0), 0);
	const autoCount = tracks.filter((t) => t.type === "auto").length;
	const remaining = available - pxSum;
	const frUnit = frSum > 0 ? remaining / frSum : 0;
	const autoSize = autoCount > 0 ? remaining / autoCount : 0;

	return tracks.map((t) => {
		if (t.type === "px") return t.value;
		if (t.type === "fr") return Math.floor(t.value * frUnit);
		return Math.floor(autoSize);
	});
}

function move(x: number, y: number): string {
	return `\x1b[${y + 1};${x + 1}H`;
}

const TICK_MS = 1000 / 30;

interface Tickable { tick(dt: number): void; }
function isTickable(p: unknown): p is Tickable { return typeof (p as Tickable).tick === "function"; }

export class TUI {
	#output: Writable;
	#style: BorderStyle;
	#layout: Layout;
	#panes: Map<string, Pane>;
	#colWidths: Array<number> = [];
	#rowHeights: Array<number> = [];
	#colOffsets: Array<number> = [];
	#rowOffsets: Array<number> = [];
	#dirtyBorders = new Set<Pane>();
	#tick: ReturnType<typeof setInterval>;
	#lastTick = Date.now();
	#input: Input | null = null;
	#hoveredPane: Pane | null = null;

	constructor(
		output: Writable,
		layout: Layout,
		style: BorderStyle = mixed,
		options?: { factory?: (name: string) => Pane; input?: Input },
	) {
		this.#output = output;
		this.#layout = layout;
		this.#style = style;
		this.#panes = this.#createPanes(options?.factory);

		if (options?.input) {
			this.#input = options.input;
			this.#input.events.on("mouse", this.#onMouse);
		}

		process.stdout.on("resize", () => this.#recalculate());
		this.#recalculate();

		this.#tick = setInterval(() => this.#frame(), TICK_MS);
		this.#tick.unref();
	}

	destroy(): void {
		clearInterval(this.#tick);
		this.#input?.events.off("mouse", this.#onMouse);
	}

	get panes(): Map<string, Pane> {
		return this.#panes;
	}

	#onMouse = (event: MouseEvent) => {
		const pane = this.#paneAtPixel(event.screenX, event.screenY);

		if (pane !== this.#hoveredPane) {
			if (this.#hoveredPane) this.#hoveredPane.events.emit("mouseleave", this.#toPaneEvent(this.#hoveredPane, event));
			this.#hoveredPane = pane;
			if (pane) pane.events.emit("mouseenter", this.#toPaneEvent(pane, event));
		}

		if (!pane) return;
		const pe = this.#toPaneEvent(pane, event);

		if (event.wheel !== null)          pane.events.emit("wheel",     pe);
		else if (event.action === "press")   pane.events.emit("mousedown", pe);
		else if (event.action === "release") pane.events.emit("mouseup",   pe);
		else                                 pane.events.emit("mousemove", pe);
	};

	#toPaneEvent(pane: Pane, e: MouseEvent): PaneMouseEvent {
		return {
			x: e.screenX - 1 - pane.x,
			y: e.screenY - 1 - pane.y,
			screenX: e.screenX, screenY: e.screenY,
			button: e.button, action: e.action,
			wheel: e.wheel, drag: e.drag,
			shift: e.shift, alt: e.alt, ctrl: e.ctrl,
		};
	}

	#paneAtPixel(screenX: number, screenY: number): Pane | null {
		const px = screenX - 1;
		const py = screenY - 1;
		for (const pane of this.#panes.values()) {
			if (px >= pane.x && px < pane.x + pane.width &&
				py >= pane.y && py < pane.y + pane.height) return pane;
		}
		return null;
	}

	#createPanes(factory?: (name: string) => Pane): Map<string, Pane> {
		const panes = new Map<string, Pane>();

		for (const name of this.#layout.cells.keys()) {
			const pane = factory ? factory(name) : new Pane();
			pane.pipe(this.#output, { end: false });
			pane.events.on("dirty", () => this.#dirtyBorders.add(pane));
			panes.set(name, pane);
		}

		return panes;
	}

	#frame(): void {
		const now = Date.now();
		const dt = now - this.#lastTick;
		this.#lastTick = now;

		if (this.#dirtyBorders.size > 0) {
			this.#drawBorders();
			this.#dirtyBorders.clear();
		}
		for (const pane of this.#panes.values()) {
			if (isTickable(pane)) pane.tick(dt);
		}
		for (const pane of this.#panes.values()) pane.render();
	}

	#recalculate(): void {
		this.#hoveredPane = null;
		this.#output.write("\x1b[2J");
		this.#colWidths = resolveTrack(this.#layout.columns, process.stdout.columns);
		this.#rowHeights = resolveTrack(this.#layout.rows, process.stdout.rows);
		this.#colOffsets = this.#colWidths.reduce<Array<number>>(
			(acc, w) => [...acc, (acc.at(-1) ?? 0) + w + 1],
			[0],
		);
		this.#rowOffsets = this.#rowHeights.reduce<Array<number>>(
			(acc, h) => [...acc, (acc.at(-1) ?? 0) + h + 1],
			[0],
		);

		for (const [name, cell] of this.#layout.cells) {
			const pane = this.#panes.get(name)!;
			let x = this.#colOffsets[cell.column] + 1;
			let y = this.#rowOffsets[cell.row] + 1;
			let width = this.#colWidths.slice(cell.column, cell.column + cell.colSpan).reduce((s, w) => s + w, 0) + (cell.colSpan - 1);
			let height = this.#rowHeights.slice(cell.row, cell.row + cell.rowSpan).reduce((s, h) => s + h, 0) + (cell.rowSpan - 1);

			if (!this.#vSegExists(cell.row, cell.column)) { x--; width++; }
			if (!this.#vSegExists(cell.row, cell.column + cell.colSpan)) { width++; }
			if (!this.#hSegExists(cell.row, cell.column)) { y--; height++; }
			if (!this.#hSegExists(cell.row + cell.rowSpan, cell.column)) { height++; }

			pane.resize({ x, y, width, height });
		}

		this.#drawBorders();
	}

	#paneAt(row: number, col: number): Pane | null {
		for (const [name, cell] of this.#layout.cells) {
			if (
				row >= cell.row && row < cell.row + cell.rowSpan &&
				col >= cell.column && col < cell.column + cell.colSpan
			) {
				return this.#panes.get(name)!;
			}
		}
		return null;
	}

	// A vertical segment (running up-down) exists at col intersection `col` in row-band `row`
	// when the panes on either side differ and at least one is bordered.
	// Outer edges count as unbounded (null), so a borderless pane at the terminal edge has no outer border.
	#vSegExists(rowBand: number, col: number): boolean {
		const numCols = this.#layout.columns.length;
		const left = col > 0 ? this.#paneAt(rowBand, col - 1) : null;
		const right = col < numCols ? this.#paneAt(rowBand, col) : null;
		if (left === right) return false;
		return (left !== null && !left.borderless) || (right !== null && !right.borderless);
	}

	// A horizontal segment (running left-right) exists at row intersection `row` in col-band `col`
	// when the panes above and below differ and at least one is bordered.
	#hSegExists(row: number, colBand: number): boolean {
		const numRows = this.#layout.rows.length;
		const above = row > 0 ? this.#paneAt(row - 1, colBand) : null;
		const below = row < numRows ? this.#paneAt(row, colBand) : null;
		if (above === below) return false;
		return (above !== null && !above.borderless) || (below !== null && !below.borderless);
	}

	#vSegBits(rowBand: number, col: number): number {
		if (!this.#vSegExists(rowBand, col)) return NN;
		const l = this.#paneAt(rowBand, col - 1);
		const r = this.#paneAt(rowBand, col);
		return (l?.highlighted || r?.highlighted) ? HV : LV;
	}

	#hSegBits(row: number, colBand: number): number {
		if (!this.#hSegExists(row, colBand)) return NN;
		const a = this.#paneAt(row - 1, colBand);
		const b = this.#paneAt(row, colBand);
		return (a?.highlighted || b?.highlighted) ? HH : LH;
	}

	// Each arm of an intersection exists only if the adjacent segment exists.
	// Weight (L vs H) is determined by the two panes flanking that segment.
	#borderBits(row: number, col: number): number {
		const numRows = this.#layout.rows.length;
		const numCols = this.#layout.columns.length;
		let bits = NN;

		if (row > 0 && this.#vSegExists(row - 1, col)) {
			const l = this.#paneAt(row - 1, col - 1), r = this.#paneAt(row - 1, col);
			bits |= (l?.highlighted || r?.highlighted) ? HU : LU;
		}
		if (row < numRows && this.#vSegExists(row, col)) {
			const l = this.#paneAt(row, col - 1), r = this.#paneAt(row, col);
			bits |= (l?.highlighted || r?.highlighted) ? HD : LD;
		}
		if (col > 0 && this.#hSegExists(row, col - 1)) {
			const a = this.#paneAt(row - 1, col - 1), b = this.#paneAt(row, col - 1);
			bits |= (a?.highlighted || b?.highlighted) ? HL : LL;
		}
		if (col < numCols && this.#hSegExists(row, col)) {
			const a = this.#paneAt(row - 1, col), b = this.#paneAt(row, col);
			bits |= (a?.highlighted || b?.highlighted) ? HR : LR;
		}

		return bits;
	}

	#drawBorders(): void {
		const colOffsets = this.#colOffsets;
		const rowOffsets = this.#rowOffsets;

		let out = "";

		for (let r = 0; r <= this.#layout.rows.length; r++) {
			const y = rowOffsets[r];

			for (let c = 0; c <= this.#layout.columns.length; c++) {
				const x = colOffsets[c];
				const bits = this.#borderBits(r, c);
				out += move(x, y) + (this.#style.get(bits) ?? " ");

				if (c < this.#layout.columns.length) {
					const above = r > 0 ? this.#paneAt(r - 1, c) : null;
					const below = r < this.#layout.rows.length ? this.#paneAt(r, c) : null;
					if (above !== below) {
						const segBits = this.#hSegBits(r, c);
						const hChar = segBits !== NN ? (this.#style.get(segBits) ?? " ") : " ";
						out += move(x + 1, y) + hChar.repeat(this.#colWidths[c]);
					}
				}
			}

			if (r < this.#layout.rows.length) {
				for (let c = 0; c <= this.#layout.columns.length; c++) {
					const left = c > 0 ? this.#paneAt(r, c - 1) : null;
					const right = c < this.#layout.columns.length ? this.#paneAt(r, c) : null;
					if (left === right) continue;
					const segBits = this.#vSegBits(r, c);
					const x = colOffsets[c];
					const vChar = segBits !== NN ? (this.#style.get(segBits) ?? " ") : " ";
					for (let dy = 1; dy <= this.#rowHeights[r]; dy++) {
						out += move(x, rowOffsets[r] + dy) + vChar;
					}
				}
			}
		}

		const color = this.#layout.border ? ansi(this.#layout.border) : "";
		this.#output.write(color ? `${color}${out}${reset}` : out);
	}

}
