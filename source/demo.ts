import { grid } from "./grid";
import { TUI } from "./tui";
import { mixed } from "./border";

process.stdout.write("\x1b[2J\x1b[H\x1b[?25l"); // clear, hide cursor

const layout = grid`
  columns : 19 11 1fr 1fr 10;
  rows    :  1  1fr  2;
  border  : #8230ea;
  areas   : logo header header header header
            sidebar sidebar main main main
            footer footer footer footer time
`;

const tui = new TUI(process.stdout, layout, mixed);
const { logo, header, sidebar, main, footer, time } = Object.fromEntries(
	tui.panes,
);

logo.write("FLUGREKORDER v1.0.0");
header.write("tui demo — press [tab] to cycle highlight, [q] to quit");
sidebar.write("sidebar");
main.write("main\npress tab to highlight a pane");
footer.write("[tab] cycle  [q] quit");

time.write("xx:xx:xx");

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

const panes = [header, sidebar, main, footer];
let focused = -1;

process.stdin.setRawMode(true);
process.stdin.resume();
process.stdin.on("data", (key: Buffer) => {
	if (key[0] === 3 || key.toString() === "q") {
		process.stdout.write("\x1b[2J\x1b[H\x1b[?25h");
		process.exit(0);
	}
	if (key.toString() === "\t") {
		if (focused >= 0) panes[focused].highlighted = false;
		focused = (focused + 1) % panes.length;
		panes[focused].highlighted = true;
	}
});
