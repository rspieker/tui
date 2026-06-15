import { EventEmitter } from "node:events";
import type { Readable } from "node:stream";

export type MouseButton = "left" | "middle" | "right" | "none";

export type MouseEvent = {
	screenX: number;
	screenY: number;
	button: MouseButton;
	action: "press" | "release" | "move";
	wheel: "up" | "down" | null;
	drag: boolean;
	shift: boolean;
	alt: boolean;
	ctrl: boolean;
};

export type InputEvents = {
	mouse: [MouseEvent];
	key: [Buffer];
};

const ENABLE  = "\x1b[?1003h\x1b[?1006h";
const DISABLE = "\x1b[?1006l\x1b[?1003l";

export class Input {
	#input: Readable;
	readonly events = new EventEmitter<InputEvents>();

	constructor(input: Readable) {
		this.#input = input;
		process.stdout.write(ENABLE);
		input.on("data", this.#onData);
	}

	#onData = (chunk: Buffer) => {
		let i = 0;
		let keyStart = 0;

		while (i < chunk.length) {
			// SGR mouse sequence: ESC [ < ... M/m
			if (chunk[i] === 0x1b && chunk[i + 1] === 0x5b && chunk[i + 2] === 0x3c) {
				if (i > keyStart) this.events.emit("key", chunk.subarray(keyStart, i));

				let j = i + 3;
				while (j < chunk.length && chunk[j] !== 0x4d && chunk[j] !== 0x6d) j++;

				if (j < chunk.length) {
					const params = chunk.toString("ascii", i + 3, j).split(";");
					if (params.length === 3) {
						const cb = parseInt(params[0], 10);
						const x  = parseInt(params[1], 10);
						const y  = parseInt(params[2], 10);
						this.events.emit("mouse", decode(cb, x, y, chunk[j] === 0x4d));
					}
					i = j + 1;
				} else {
					// Incomplete sequence — pass remainder through as key data
					this.events.emit("key", chunk.subarray(i));
					return;
				}

				keyStart = i;
			} else {
				i++;
			}
		}

		if (keyStart < chunk.length) this.events.emit("key", chunk.subarray(keyStart));
	};

	destroy(): void {
		this.#input.off("data", this.#onData);
		process.stdout.write(DISABLE);
	}
}

function decode(cb: number, x: number, y: number, isPress: boolean): MouseEvent {
	const isWheel  = (cb & 64) !== 0;
	const isMotion = (cb & 32) !== 0;
	const btn      = cb & 3;

	let button: MouseButton = "none";
	let action: "press" | "release" | "move" = isPress ? "press" : "release";
	let wheel: "up" | "down" | null = null;
	let drag = false;

	if (isWheel) {
		wheel  = btn === 0 ? "up" : "down";
		action = "press";
	} else if (isMotion) {
		action = "move";
		drag   = btn !== 3;
		if (drag) button = btn === 0 ? "left" : btn === 1 ? "middle" : "right";
	} else {
		button = btn === 0 ? "left" : btn === 1 ? "middle" : "right";
	}

	return {
		screenX: x, screenY: y,
		button, action, wheel, drag,
		shift: (cb & 4)  !== 0,
		alt:   (cb & 8)  !== 0,
		ctrl:  (cb & 16) !== 0,
	};
}
