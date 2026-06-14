type RGB = [number, number, number];

const NAMED_RGB: Record<string, RGB> = {
	black:          [  0,   0,   0],
	red:            [170,   0,   0],
	green:          [  0, 170,   0],
	yellow:         [170, 170,   0],
	blue:           [  0,   0, 170],
	magenta:        [170,   0, 170],
	cyan:           [  0, 170, 170],
	white:          [170, 170, 170],
	gray:           [ 85,  85,  85],
	"bright-black": [ 85,  85,  85],
	"bright-red":   [255,  85,  85],
	"bright-green": [ 85, 255,  85],
	"bright-yellow":[255, 255,  85],
	"bright-blue":  [ 85,  85, 255],
	"bright-magenta":[255, 85, 255],
	"bright-cyan":  [ 85, 255, 255],
	"bright-white": [255, 255, 255],
};

const NAMED_ANSI: Record<string, number> = {
	black: 30, red: 31, green: 32, yellow: 33,
	blue: 34, magenta: 35, cyan: 36, white: 37,
	gray: 90, "bright-black": 90,
	"bright-red": 91, "bright-green": 92, "bright-yellow": 93,
	"bright-blue": 94, "bright-magenta": 95, "bright-cyan": 96,
	"bright-white": 97,
};

export function colorLevel(): 1 | 2 | 3 {
	const ct = process.env.COLORTERM?.toLowerCase();
	if (ct === "truecolor" || ct === "24bit") return 3;
	if (process.env.TERM?.includes("256color")) return 2;
	return 1;
}

function parseHex(hex: string): RGB | null {
	const s = hex.replace(/^#/, "");
	const expanded = s.length === 3 ? s.split("").map(c => c + c).join("") : s;
	if (expanded.length !== 6) return null;
	const n = parseInt(expanded, 16);
	if (isNaN(n)) return null;
	return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}

function dist([r1, g1, b1]: RGB, [r2, g2, b2]: RGB): number {
	return (r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2;
}

function nearest16(rgb: RGB): number {
	let best = 30, bestDist = Infinity;
	for (const [name, namedRgb] of Object.entries(NAMED_RGB)) {
		const d = dist(rgb, namedRgb);
		if (d < bestDist) { bestDist = d; best = NAMED_ANSI[name]; }
	}
	return best;
}

function cubeValue(n: number): number {
	return n === 0 ? 0 : 55 + 40 * n;
}

function nearestCubeLevel(v: number): number {
	if (v < 48) return 0;
	if (v < 115) return 1;
	return Math.min(5, Math.round((v - 55) / 40));
}

function nearest256(rgb: RGB): number {
	const [r, g, b] = rgb;
	const cr = nearestCubeLevel(r), cg = nearestCubeLevel(g), cb = nearestCubeLevel(b);
	const cubeIdx = 16 + 36 * cr + 6 * cg + cb;
	const cubeRgb: RGB = [cubeValue(cr), cubeValue(cg), cubeValue(cb)];

	const gray = Math.round(r * 0.299 + g * 0.587 + b * 0.114);
	const gsLevel = Math.max(0, Math.min(23, Math.round((gray - 8) / 10)));
	const gsIdx = 232 + gsLevel;
	const gsRgb: RGB = [8 + 10 * gsLevel, 8 + 10 * gsLevel, 8 + 10 * gsLevel];

	return dist(rgb, cubeRgb) <= dist(rgb, gsRgb) ? cubeIdx : gsIdx;
}

export function ansi(color: string, level = colorLevel()): string {
	const key = color.toLowerCase();
	const named = NAMED_ANSI[key];
	if (named !== undefined) return `\x1b[${named}m`;

	const rgb = parseHex(color);
	if (!rgb) return "";

	if (level === 3) return `\x1b[38;2;${rgb[0]};${rgb[1]};${rgb[2]}m`;
	if (level === 2) return `\x1b[38;5;${nearest256(rgb)}m`;
	return `\x1b[${nearest16(rgb)}m`;
}

export const reset = "\x1b[0m";
