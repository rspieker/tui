// Returns the byte-length of the CSI escape sequence starting at `i`, or 0.
function ansiLen(text: string, i: number): number {
	if (text.charCodeAt(i) !== 0x1b || text.charCodeAt(i + 1) !== 0x5b) return 0;
	let j = i + 2;
	while (j < text.length && text.charCodeAt(j) < 0x40) j++;
	return j < text.length ? j - i + 1 : 0;
}

function cpWidth(cp: number): 0 | 1 | 2 {
	if (cp < 0x20 || (cp >= 0x7f && cp < 0xa0)) return 0;
	if (cp < 0x1100) return 1;
	if (
		cp <= 0x115f || cp === 0x2329 || cp === 0x232a ||
		(cp >= 0x2e80 && cp <= 0x303e) ||
		(cp >= 0x3040 && cp <= 0xa4cf) ||
		(cp >= 0xac00 && cp <= 0xd7a3) ||
		(cp >= 0xf900 && cp <= 0xfaff) ||
		(cp >= 0xfe10 && cp <= 0xfe19) ||
		(cp >= 0xfe30 && cp <= 0xfe6f) ||
		(cp >= 0xff01 && cp <= 0xff60) ||
		(cp >= 0xffe0 && cp <= 0xffe6) ||
		(cp >= 0x1f300 && cp <= 0x1f64f) ||
		(cp >= 0x1f900 && cp <= 0x1f9ff) ||
		(cp >= 0x20000 && cp <= 0x2fffd) ||
		(cp >= 0x30000 && cp <= 0x3fffd)
	) return 2;
	return 1;
}

export function textWidth(text: string): number {
	let width = 0;
	let i = 0;
	while (i < text.length) {
		const al = ansiLen(text, i);
		if (al > 0) { i += al; continue; }
		const cp = text.codePointAt(i) ?? 0;
		width += cpWidth(cp);
		i += cp > 0xffff ? 2 : 1;
	}
	return width;
}

export function clip(text: string, maxCols: number): string {
	let out = "";
	let cols = 0;
	let i = 0;
	while (i < text.length) {
		const al = ansiLen(text, i);
		if (al > 0) { out += text.slice(i, i + al); i += al; continue; }
		const cp = text.codePointAt(i) ?? 0;
		const w = cpWidth(cp);
		if (cols + w > maxCols) break;
		out += String.fromCodePoint(cp);
		cols += w;
		i += cp > 0xffff ? 2 : 1;
	}
	return out;
}

export function pad(text: string, targetCols: number): string {
	const deficit = targetCols - textWidth(text);
	return deficit > 0 ? text + " ".repeat(deficit) : text;
}
