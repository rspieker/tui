# tui

A composable terminal UI library for Node.js. Zero dependencies — pure TypeScript built on Node.js streams and ANSI escape sequences.

## Concepts

- **Layout** — a CSS Grid-inspired template that defines columns, rows, and named areas
- **Pane** — a named content area; a Node.js `Transform` stream you write to
- **Widget** — a `Pane` subclass with full draw control and a per-frame tick
- **TUI** — the orchestrator: manages layout, renders borders at 30 fps, routes mouse events
- **Input** — wraps stdin, parses keyboard and mouse events

## Quick start

```typescript
import { grid, TUI, Pane, Input, mixed } from "./source";

process.stdout.write("\x1b[?25l"); // hide cursor

const layout = grid`
  columns : 1fr 1fr;
  rows    : 1fr;
  areas   : left right;
`;

const input = new Input(process.stdin);
const tui   = new TUI(process.stdout, layout, mixed, { input });

const { left, right } = Object.fromEntries(tui.panes);

left.write("hello");
right.write("world");

process.stdin.setRawMode(true);
process.stdin.resume();

process.on("SIGINT", () => { input.destroy(); process.exit(); });
input.events.on("key", (key) => {
  if (key[0] === 3) { input.destroy(); process.exit(); }
});
```

## Layout

Layouts are defined with the `grid` template tag using a CSS Grid-like syntax.

```typescript
const layout = grid`
  columns : 24 1fr;
  rows    :  3 1fr 3;
  border  : #8230ea;
  areas   : header header
            sidebar main
            footer  footer;
`;
```

### Track units

| Unit | Description |
|------|-------------|
| `N` or `Npx` | Fixed character width/height |
| `Nfr` | Fractional share of remaining space |
| `auto` | Equal share of remaining space |

### Spanning

Repeat an area name across multiple cells to span columns or rows:

```
areas : header header header
        sidebar main   main;
```

### Border color

`border` accepts a named color (`cyan`, `red`, …) or a hex value (`#8230ea`). Omit it for no border coloring.

## Pane

Panes are Node.js `Transform` streams. Write text to them directly or pipe any readable.

```typescript
pane.write("line one\nline two\n");
someStream.pipe(pane);
```

Content is word-wrapped to the pane width and scrolled to show the most recent lines.

### Properties

| Property | Type | Description |
|----------|------|-------------|
| `x` | `number` | Terminal column of content area (0-indexed) |
| `y` | `number` | Terminal row of content area (0-indexed) |
| `width` | `number` | Content area width in columns |
| `height` | `number` | Content area height in rows |
| `highlighted` | `boolean` | Draws adjacent borders heavy; emits `dirty` |
| `borderless` | `boolean` | Suppresses all borders around this pane; emits `dirty` |

### Borderless panes

A borderless pane draws no surrounding borders. Borders between a borderless pane and a bordered neighbour are still drawn (the bordered side wins). A borderless pane at the terminal edge has no outer border, and its content area expands to reclaim the space where borders would have been.

```typescript
pane.borderless = true;
```

### Mouse events

When `Input` is passed to `TUI`, panes receive mouse events on `pane.events`:

```typescript
pane.events.on("mousedown",  (e: PaneMouseEvent) => { … });
pane.events.on("mouseup",    (e: PaneMouseEvent) => { … });
pane.events.on("mousemove",  (e: PaneMouseEvent) => { … });
pane.events.on("mouseenter", (e: PaneMouseEvent) => { … });
pane.events.on("mouseleave", (e: PaneMouseEvent) => { … });
pane.events.on("wheel",      (e: PaneMouseEvent) => { … });
```

`PaneMouseEvent` fields:

| Field | Type | Description |
|-------|------|-------------|
| `x` | `number` | Pane-local column, 0-indexed |
| `y` | `number` | Pane-local row, 0-indexed |
| `screenX` | `number` | Terminal column, 1-indexed |
| `screenY` | `number` | Terminal row, 1-indexed |
| `button` | `"left" \| "middle" \| "right" \| "none"` | |
| `action` | `"press" \| "release" \| "move"` | |
| `wheel` | `"up" \| "down" \| null` | |
| `drag` | `boolean` | Motion with a button held |
| `shift` / `alt` / `ctrl` | `boolean` | Modifier keys |

## Widget

`Widget` extends `Pane` with full control over rendering. Extend it and implement `draw(ctx)`.

```typescript
import { Widget, type WidgetContext } from "./source";

class ClockWidget extends Widget {
  #time = "";

  tick(_dt: number) {
    const now = new Date().toLocaleTimeString();
    if (now !== this.#time) { this.#time = now; this.invalidate(); }
  }

  draw(ctx: WidgetContext) {
    ctx.clear();
    ctx.write(0, 0, this.#time);
  }
}
```

### WidgetContext

| Method / Property | Description |
|-------------------|-------------|
| `write(x, y, text)` | Write text at pane-local coordinates. Clips to pane bounds. ANSI escape codes pass through without consuming column budget. |
| `clear()` | Fill the entire content area with spaces |
| `width` | Content area width |
| `height` | Content area height |

### Lifecycle

| Method | Description |
|--------|-------------|
| `tick(dt)` | Called every frame (~33 ms). Override for time-based updates. |
| `draw(ctx)` | Called when the widget is dirty. Must be implemented. |
| `invalidate()` | Protected. Marks the widget for redraw on the next frame. |

### Registering widgets

Pass a `factory` function to `TUI` to provide custom panes or widgets by name:

```typescript
const tui = new TUI(process.stdout, layout, mixed, {
  factory: (name) => name === "clock" ? new ClockWidget() : new Pane(),
  input,
});
```

## Input

`Input` wraps a `Readable` (typically `process.stdin`), enables SGR extended mouse tracking, and emits typed events.

```typescript
const input = new Input(process.stdin);

input.events.on("key",   (buf: Buffer)     => { … });
input.events.on("mouse", (e: MouseEvent)   => { … });
```

`key` events carry the raw bytes — handle `Ctrl+C` with `buf[0] === 3`, regular characters with `buf.toString()`.

Pass `input` to `TUI` to enable pane-level mouse routing:

```typescript
const tui = new TUI(process.stdout, layout, mixed, { input });
```

### Cleanup

Always call `input.destroy()` before exiting to disable mouse tracking in the terminal:

```typescript
process.on("SIGINT", () => { input.destroy(); process.exit(); });
input.events.on("key", (key) => {
  if (key[0] === 3) { input.destroy(); process.exit(); }
});
```

## Border styles

Five built-in styles: `ascii`, `thin`, `thick`, `mixed`, `rounded`.

```typescript
import { TUI, thin } from "./source";
new TUI(process.stdout, layout, thin);
```

`mixed` (the default) renders light borders normally and heavy borders when an adjacent pane is `highlighted`.

## Text utilities

```typescript
import { textWidth, clip, pad } from "./source";

textWidth("hello 🌍")          // visual column count, ANSI-aware
clip("hello world", 5)         // "hello" — clips to N columns, preserves ANSI codes
pad("hi", 10)                  // "hi        " — pads to N visual columns
```

## Colors

```typescript
import { ansi, reset, colorLevel } from "./source";

const orange = ansi("#ff6600");   // auto-downgrades: truecolor → 256 → 16
const bold   = ansi("bold");
process.stdout.write(`${orange}${bold}hello${reset}`);
```

`colorLevel()` returns `1`, `2`, or `3` for the detected terminal color support.
