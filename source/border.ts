export const NN = 0 << 0;
export const LU = 1 << 0;
export const LR = 1 << 1;
export const LD = 1 << 2;
export const LL = 1 << 3;
export const HU = 1 << 4;
export const HR = 1 << 5;
export const HD = 1 << 6;
export const HL = 1 << 7;

export const LV = LU | LD;
export const HV = HU | HD;
export const LH = LR | LL;
export const HH = HR | HL;

export type BorderStyle = Map<number, string>;

export const ascii: BorderStyle = new Map([
	[LH, /*      */ "-"],
	[LV, /*      */ "|"],
	[LD | LR, /* */ "+"],
	[LD | LL, /* */ "+"],
	[LU | LR, /* */ "+"],
	[LU | LL, /* */ "+"],
	[LV | LR, /* */ "+"],
	[LV | LL, /* */ "+"],
	[LD | LH, /* */ "+"],
	[LU | LH, /* */ "+"],
	[LV | LH, /* */ "+"],
	[LL, /*      */ "-"],
	[LU, /*      */ "|"],
	[LR, /*      */ "|"],
	[LD, /*      */ "|"],
]);

export const thin: BorderStyle = new Map([
	[LH, /*      */ "─"],
	[LV, /*      */ "│"],
	[LD | LR, /* */ "┌"],
	[LD | LL, /* */ "┐"],
	[LU | LR, /* */ "└"],
	[LU | LL, /* */ "┘"],
	[LV | LR, /* */ "├"],
	[LV | LL, /* */ "┤"],
	[LD | LH, /* */ "┬"],
	[LU | LH, /* */ "┴"],
	[LV | LH, /* */ "┼"],
	[LL, /*      */ "╴"],
	[LU, /*      */ "╵"],
	[LR, /*      */ "╶"],
	[LD, /*      */ "╷"],
]);

export const thick: BorderStyle = new Map([
	[HH, /*      */ "━"],
	[HV, /*      */ "┃"],
	[HD | HL, /* */ "┓"],
	[HD | HR, /* */ "┏"],
	[HU | HR, /* */ "┗"],
	[HU | HL, /* */ "┛"],
	[HV | HR, /* */ "┣"],
	[HD | HH, /* */ "┳"],
	[HU | HH, /* */ "┻"],
	[HV | HH, /* */ "╋"],
	[HL, /*      */ "╸"],
	[HU, /*      */ "╹"],
	[HR, /*      */ "╺"],
	[HD, /*      */ "╻"],
]);

export const mixed: BorderStyle = new Map([
	[LH, /*                */ "─"],
	[HH, /*                */ "━"],
	[LV, /*                */ "│"],
	[HV, /*                */ "┃"],

	[LD | LR, /*           */ "┌"],
	[LD | HR, /*           */ "┍"],
	[HD | LR, /*           */ "┎"],
	[HD | HR, /*           */ "┏"],
	[LD | LL, /*           */ "┐"],
	[LD | HL, /*           */ "┑"],
	[HD | LL, /*           */ "┒"],
	[HD | HL, /*           */ "┓"],
	[LU | LR, /*           */ "└"],
	[LU | HR, /*           */ "┕"],
	[HU | LR, /*           */ "┖"],
	[HU | HR, /*           */ "┗"],
	[LU | LL, /*           */ "┘"],
	[LU | HL, /*           */ "┙"],
	[HU | LL, /*           */ "┚"],
	[HU | HL, /*           */ "┛"],
	[LV | LR, /*           */ "├"],
	[LV | HR, /*           */ "┝"],
	[HU | LR | LD, /*      */ "┞"],
	[HD | LR | LU, /*      */ "┟"],
	[HV | LR, /*           */ "┠"],
	[LD | HR | HU, /*      */ "┡"],
	[LU | HR | HD, /*      */ "┢"],
	[HV | HR, /*           */ "┣"],
	[LV | LL, /*           */ "┤"],
	[LV | HL, /*           */ "┥"],
	[HU | LL | LD, /*      */ "┦"],
	[HD | LL | LU, /*      */ "┧"],
	[HV | LL, /*           */ "┨"],
	[LD | HL | HU, /*      */ "┩"],
	[LU | HL | HD, /*      */ "┪"],
	[HV | HL, /*           */ "┫"],
	[LD | LH, /*           */ "┬"],
	[HL | LR | LD, /*      */ "┭"],
	[HR | LL | LD, /*      */ "┮"],
	[LD | HH, /*           */ "┯"],
	[HD | LH, /*           */ "┰"],
	[LR | HL | HD, /*      */ "┱"],
	[LL | HR | HD, /*      */ "┲"],
	[HD | HH, /*           */ "┳"],
	[LU | LH, /*           */ "┴"],
	[HL | LR | LU, /*      */ "┵"],
	[HR | LL | LU, /*      */ "┶"],
	[LU | HH, /*           */ "┷"],
	[HU | LH, /*           */ "┸"],
	[LR | HL | HU, /*      */ "┹"],
	[LL | HR | HU, /*      */ "┺"],
	[HU | HH, /*           */ "┻"],
	[LV | LH, /*           */ "┼"],
	[HL | LR | LV, /*      */ "┽"],
	[HR | LL | LV, /*      */ "┾"],
	[LV | HH, /*           */ "┿"],
	[HU | LD | LH, /*      */ "╀"],
	[HD | LU | LH, /*      */ "╁"],
	[HV | LH, /*           */ "╂"],
	[HL | HU | LR | LD, /* */ "╃"],
	[HR | HU | LL | LD, /* */ "╄"],
	[HL | HD | LR | LU, /* */ "╅"],
	[HR | HD | LL | LU, /* */ "╆"],
	[LD | HU | HH, /*      */ "╇"],
	[LU | HD | HH, /*      */ "╈"],
	[LR | HL | HV, /*      */ "╉"],
	[LL | HR | HV, /*      */ "╊"],
	[HV | HH, /*           */ "╋"],

	[LL, /*                */ "╴"],
	[LU, /*                */ "╵"],
	[LR, /*                */ "╶"],
	[LD, /*                */ "╷"],
	[HL, /*                */ "╸"],
	[HU, /*                */ "╹"],
	[HR, /*                */ "╺"],
	[HD, /*                */ "╻"],
	[LL | HR, /*           */ "╼"],
	[LU | HD, /*           */ "╽"],
	[HL | LR, /*           */ "╾"],
	[HU | LD, /*           */ "╿"],
]);

export const rounded: BorderStyle = new Map([
	...thin,
	[LD | LR, "╭"],
	[LD | LL, "╮"],
	[LU | LL, "╯"],
	[LU | LR, "╰"],
]);

export type PaneInfo = { borderless: boolean; highlighted: boolean };

type PaneAt = (row: number, col: number) => PaneInfo | null;

export function hasVertical(
	rowBand: number,
	col: number,
	numCols: number,
	paneAt: PaneAt,
): boolean {
	const left = col > 0 ? paneAt(rowBand, col - 1) : null;
	const right = col < numCols ? paneAt(rowBand, col) : null;
	if (left === right) return false;
	return (
		(left !== null && !left.borderless) || (right !== null && !right.borderless)
	);
}

export function hasHorizontal(
	row: number,
	colBand: number,
	numRows: number,
	paneAt: PaneAt,
): boolean {
	const above = row > 0 ? paneAt(row - 1, colBand) : null;
	const below = row < numRows ? paneAt(row, colBand) : null;
	if (above === below) return false;
	return (
		(above !== null && !above.borderless) ||
		(below !== null && !below.borderless)
	);
}

export function verticalBits(
	rowBand: number,
	col: number,
	numCols: number,
	paneAt: PaneAt,
): number {
	if (!hasVertical(rowBand, col, numCols, paneAt)) return NN;
	const l = paneAt(rowBand, col - 1);
	const r = paneAt(rowBand, col);
	return l?.highlighted || r?.highlighted ? HV : LV;
}

export function horizontalBits(
	row: number,
	colBand: number,
	numRows: number,
	paneAt: PaneAt,
): number {
	if (!hasHorizontal(row, colBand, numRows, paneAt)) return NN;
	const a = paneAt(row - 1, colBand);
	const b = paneAt(row, colBand);
	return a?.highlighted || b?.highlighted ? HH : LH;
}

export function intersectionBits(
	row: number,
	col: number,
	numRows: number,
	numCols: number,
	paneAt: PaneAt,
): number {
	let bits = NN;
	if (row > 0 && hasVertical(row - 1, col, numCols, paneAt)) {
		const l = paneAt(row - 1, col - 1),
			r = paneAt(row - 1, col);
		bits |= l?.highlighted || r?.highlighted ? HU : LU;
	}
	if (row < numRows && hasVertical(row, col, numCols, paneAt)) {
		const l = paneAt(row, col - 1),
			r = paneAt(row, col);
		bits |= l?.highlighted || r?.highlighted ? HD : LD;
	}
	if (col > 0 && hasHorizontal(row, col - 1, numRows, paneAt)) {
		const a = paneAt(row - 1, col - 1),
			b = paneAt(row, col - 1);
		bits |= a?.highlighted || b?.highlighted ? HL : LL;
	}
	if (col < numCols && hasHorizontal(row, col, numRows, paneAt)) {
		const a = paneAt(row - 1, col),
			b = paneAt(row, col);
		bits |= a?.highlighted || b?.highlighted ? HR : LR;
	}
	return bits;
}
