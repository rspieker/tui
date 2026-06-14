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
