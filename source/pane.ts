import { EventEmitter } from "node:events";
import { Transform, type TransformCallback, type TransformOptions } from "node:stream";
import type { MouseButton } from "./input";

export type PaneOptions = {
	x: number;
	y: number;
	width: number;
	height: number;
	maxLines?: number;
};

export type PaneMouseEvent = {
	x: number;       // pane-local, 0-indexed
	y: number;       // pane-local, 0-indexed
	screenX: number; // terminal column, 1-indexed
	screenY: number; // terminal row, 1-indexed
	button: MouseButton;
	action: "press" | "release" | "move";
	wheel: "up" | "down" | null;
	drag: boolean;
	shift: boolean;
	alt: boolean;
	ctrl: boolean;
};

export type PaneEvents = {
	dirty: [];
	mousedown:  [PaneMouseEvent];
	mouseup:    [PaneMouseEvent];
	mousemove:  [PaneMouseEvent];
	mouseenter: [PaneMouseEvent];
	mouseleave: [PaneMouseEvent];
	wheel:      [PaneMouseEvent];
};

export class Pane extends Transform {
	#x: number;
	#y: number;
	#width: number;
	#height: number;
	#highlighted = false;
	#borderless = false;
	#buffer = "";
	#lines: Array<string> = [];
	#contentDirty = false;
	#maxLines: number;
	readonly events = new EventEmitter<PaneEvents>();

	constructor(options: PaneOptions & TransformOptions = { x: 0, y: 0, width: 0, height: 0 }) {
		const { x, y, width, height, maxLines = 10_000, ...rest } = options;
		super(rest);
		this.#x = x;
		this.#y = y;
		this.#width = width;
		this.#height = height;
		this.#maxLines = maxLines;
	}

	get highlighted(): boolean {
		return this.#highlighted;
	}

	set highlighted(value: boolean) {
		if (this.#highlighted === value) return;
		this.#highlighted = value;
		this.events.emit("dirty");
	}

	get borderless(): boolean {
		return this.#borderless;
	}

	set borderless(value: boolean) {
		if (this.#borderless === value) return;
		this.#borderless = value;
		this.events.emit("dirty");
	}

	resize(options: PaneOptions): void {
		this.#x = options.x;
		this.#y = options.y;
		this.#width = options.width;
		this.#height = options.height;
		this.#contentDirty = true;
		this.events.emit("dirty");
	}

	get x(): number { return this.#x; }
	get y(): number { return this.#y; }
	get width(): number { return this.#width; }
	get height(): number { return this.#height; }

	_transform(chunk: Buffer | string, _encoding: BufferEncoding, callback: TransformCallback): void {
		const text = chunk instanceof Buffer ? chunk.toString() : chunk;
		const parts = (this.#buffer + text).split(/\n/);
		this.#buffer = parts.pop() ?? "";
		this.#lines.push(...parts);
		if (this.#lines.length > this.#maxLines) this.#lines.splice(0, this.#lines.length - this.#maxLines);
		this.#contentDirty = true;
		callback();
	}

	_flush(callback: TransformCallback): void {
		if (this.#buffer.length) {
			this.#lines.push(this.#buffer);
			this.#buffer = "";
			this.#contentDirty = true;
		}
		callback();
	}

	render(): void {
		if (!this.#contentDirty || this.#width === 0 || this.#height === 0) return;
		this.#contentDirty = false;

		const wrap = new RegExp(`.{1,${this.#width}}`);
		const all = this.#buffer.length > 0 ? [...this.#lines, this.#buffer] : this.#lines;
		const lines = all
			.slice(-this.#height)
			.flatMap((line) => line.match(wrap) ?? [""])
			.slice(-this.#height);

		const out = lines
			.map((line, i) => `\x1b[${this.#y + i + 1};${this.#x + 1}H${line}`)
			.join("");

		this.push(out);
	}
}
