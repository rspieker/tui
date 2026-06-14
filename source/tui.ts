import type { Writable } from "node:stream";
import { type BorderStyle, mixed, LU, LR, LD, LL, HU, HR, HD, HL, LV, HV, LH, HH, NN } from "./border";
import { type Layout, type GridTrack } from "./grid";
import { Pane } from "./pane";
import { ansi, reset } from "./color";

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

	constructor(output: Writable, layout: Layout, style: BorderStyle = mixed) {
		this.#output = output;
		this.#layout = layout;
		this.#style = style;
		this.#panes = this.#createPanes();

		process.stdout.on("resize", () => this.#recalculate());
		this.#recalculate();

		this.#tick = setInterval(() => this.#frame(), TICK_MS);
		this.#tick.unref();
	}

	destroy(): void {
		clearInterval(this.#tick);
	}

	get panes(): Map<string, Pane> {
		return this.#panes;
	}

	#createPanes(): Map<string, Pane> {
		const panes = new Map<string, Pane>();

		for (const name of this.#layout.cells.keys()) {
			const pane = new Pane();
			pane.pipe(this.#output, { end: false });
			pane.events.on("dirty", () => this.#dirtyBorders.add(pane));
			panes.set(name, pane);
		}

		return panes;
	}

	#frame(): void {
		if (this.#dirtyBorders.size > 0) {
			this.#drawBorders();
			this.#dirtyBorders.clear();
		}
		for (const pane of this.#panes.values()) pane.render();
	}

	#recalculate(): void {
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
			const x = this.#colOffsets[cell.column] + 1;
			const y = this.#rowOffsets[cell.row] + 1;
			const width = this.#colWidths.slice(cell.column, cell.column + cell.colSpan).reduce((s, w) => s + w, 0) + (cell.colSpan - 1);
			const height = this.#rowHeights.slice(cell.row, cell.row + cell.rowSpan).reduce((s, h) => s + h, 0) + (cell.rowSpan - 1);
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
	// when the panes on either side differ — outer edges always exist.
	#vSegExists(rowBand: number, col: number): boolean {
		const numCols = this.#layout.columns.length;
		if (col === 0 || col === numCols) return true;
		return this.#paneAt(rowBand, col - 1) !== this.#paneAt(rowBand, col);
	}

	// A horizontal segment (running left-right) exists at row intersection `row` in col-band `col`
	// when the panes above and below differ — outer edges always exist.
	#hSegExists(row: number, colBand: number): boolean {
		const numRows = this.#layout.rows.length;
		if (row === 0 || row === numRows) return true;
		return this.#paneAt(row - 1, colBand) !== this.#paneAt(row, colBand);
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
					const segBits = this.#hSegBits(r, c);
					if (segBits !== NN) {
						out += move(x + 1, y) + (this.#style.get(segBits) ?? " ").repeat(this.#colWidths[c]);
					}
				}
			}

			if (r < this.#layout.rows.length) {
				for (let c = 0; c <= this.#layout.columns.length; c++) {
					const segBits = this.#vSegBits(r, c);
					if (segBits === NN) continue;
					const x = colOffsets[c];
					const char = this.#style.get(segBits) ?? " ";
					for (let dy = 1; dy <= this.#rowHeights[r]; dy++) {
						out += move(x, rowOffsets[r] + dy) + char;
					}
				}
			}
		}

		const color = this.#layout.border ? ansi(this.#layout.border) : "";
		this.#output.write(color ? `${color}${out}${reset}` : out);
	}

}
