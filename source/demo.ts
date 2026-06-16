import { mixed, ascii } from "./border";
import { grid } from "./grid";
import { Input } from "./input";
import { Pane } from "./pane";
import { TUI } from "./tui";
import { Widget, type WidgetContext } from "./widget";

process.stdout.write("\x1b[2J\x1b[H\x1b[?25l"); // clear, hide cursor

const layout = grid`
  columns : 20 11 1fr 1fr 10;
  rows    :  2  1fr  2;
  border  : #8230ea;
  areas   : logo header header header header
            sidebar sidebar main main main
            footer footer footer footer time
`;

class LogoWidget extends Widget {
	draw(ctx: WidgetContext) {
		const paint = (s: string) =>
			`\x1b[38;5;15m\x1b[48;5;166m${s.padEnd(ctx.width)}\x1b[0m`;
		ctx.write(0, 0, paint(" 🮞🮜🮞🮜 FLUGREKORDER  "));
		ctx.write(0, 1, paint("🮞🮜🮞🮜  v1.0.0        "));
	}
}

const input = new Input(process.stdin);
const style = Math.random() > 0.7 ? ascii : mixed;

const tui = new TUI(process.stdout, layout, style, {
	factory: (name) => (name === "logo" ? new LogoWidget() : new Pane()),
	input,
});

const { logo, header, sidebar, main, footer, time } = Object.fromEntries(
	tui.panes,
);

logo.borderless = true;
header.borderless = true;
header.write("tui demo — press [tab] to cycle highlight, [q] to quit");
sidebar.write("sidebar");
main.write("main\npress tab to highlight a pane");
footer.write("[tab] cycle  [q] quit");

main.events.on("wheel", (event) => {
	if (event.wheel) {
		main.write(`${event.wheel}\n`);
	}
});
main.events.on("mousemove", (event) => {
	main.write(`x: ${event.x}, y: ${event.y}\n`);
});

setInterval(() => {
	const date = new Date();
	const timeformat = [date.getHours(), date.getMinutes(), date.getSeconds()]
		.map((t) => `00${t}`.slice(-2))
		.join(":");
	const dateformat = [date.getFullYear(), date.getMonth() + 1, date.getDate()]
		.map((t) => (t < 10 ? `0${t}` : t))
		.join("-");

	time.write(`\n${dateformat}\n${timeformat}`);
}, 1000);

const panes = [sidebar, main, footer];
let focused = -1;

process.stdin.setRawMode(true);
process.stdin.resume();

process.on("SIGINT", () => {
	input.destroy();
	process.stdout.write("\x1b[2J\x1b[H\x1b[?25h");
	process.exit(0);
});

input.events.on("key", (key: Buffer) => {
	if (key[0] === 3 || key.toString() === "q") {
		input.destroy();
		process.stdout.write("\x1b[2J\x1b[H\x1b[?25h");
		process.exit(0);
	}
	if (key.toString() === "\t") {
		if (focused >= 0) panes[focused].highlighted = false;
		focused = (focused + 1) % panes.length;
		panes[focused].highlighted = true;
	}
});
