import { Pane } from "./pane";
import { clip } from "./text";

export type WidgetContext = {
	readonly width: number;
	readonly height: number;
	write(x: number, y: number, text: string): void;
	clear(): void;
};

export abstract class Widget extends Pane {
	#dirty = true;

	protected invalidate(): void {
		this.#dirty = true;
	}

	tick(_dt: number): void {}

	abstract draw(ctx: WidgetContext): void;

	override render(): void {
		if (!this.#dirty || this.width === 0 || this.height === 0) return;
		this.#dirty = false;

		const ox = this.x;
		const oy = this.y;
		const w = this.width;
		const h = this.height;

		const ctx: WidgetContext = {
			width: w,
			height: h,
			write: (x: number, y: number, text: string) => {
				if (x < 0 || x >= w || y < 0 || y >= h) return;
				this.push(`\x1b[${oy + y + 1};${ox + x + 1}H${clip(text, w - x)}`);
			},
			clear: () => {
				const blank = " ".repeat(w);
				for (let row = 0; row < h; row++) {
					this.push(`\x1b[${oy + row + 1};${ox + 1}H${blank}`);
				}
			},
		};

		this.draw(ctx);
	}
}
