export type GridTrack = { type: "px" | "fr" | "auto"; value: number };

export type CellLayout = {
	row: number;
	column: number;
	rowSpan: number;
	colSpan: number;
};

export type Layout = {
	columns: Array<GridTrack>;
	rows: Array<GridTrack>;
	cells: Map<string, CellLayout>;
	border?: string;
};

function parseTrack(input: string): GridTrack {
	if (input.endsWith("fr")) return { type: "fr", value: parseFloat(input) };
	if (input.endsWith("px")) return { type: "px", value: parseInt(input, 10) };

	const n = Number(input);
	if (!Number.isNaN(n)) return { type: "px", value: n };

	return { type: "auto", value: 0 };
}

export function grid(
	templates: TemplateStringsArray,
	...values: Array<unknown>
): Layout {
	const merged = templates
		.reduce(
			(c, v, i) => c + v + (i < values.length ? String(values[i]) : ""),
			"",
		)
		.replace(/[\n\r]+/g, " ");

	const definitions = /([^:]+):([^;\n]+)(?:;|$)/gm;
	const config: Record<string, Array<string>> = {};
	let match: RegExpExecArray | null;

	while ((match = definitions.exec(merged))) {
		const [, key, value] = match;
		config[key.trim()] = value.trim().split(/\s+/);
	}

	const problems: Array<string> = [];
	if (!config.columns) problems.push(`missing 'columns' definition`);
	if (!config.rows) problems.push(`missing 'rows' definition`);
	if (!config.areas) problems.push(`missing 'areas' definition`);

	const columns = (config.columns ?? []).map(parseTrack);
	const rows = (config.rows ?? []).map(parseTrack);

	if (config.areas && config.areas.length !== columns.length * rows.length)
		problems.push(
			`expected ${columns.length * rows.length} areas, got ${config.areas.length}`,
		);

	if (problems.length) throw new Error(`GridError: ${problems.join(", ")}`);

	const cells = new Map<string, CellLayout>();

	for (let r = 0; r < rows.length; ++r) {
		for (let c = 0; c < columns.length; ++c) {
			const area = config.areas[r * columns.length + c];
			if (area === ".") continue;

			if (!cells.has(area)) {
				cells.set(area, { row: r, column: c, rowSpan: 1, colSpan: 1 });
			} else {
				const cell = cells.get(area)!;
				cell.colSpan = Math.max(cell.colSpan, c - cell.column + 1);
				cell.rowSpan = Math.max(cell.rowSpan, r - cell.row + 1);
			}
		}
	}

	return { columns, rows, cells, border: config.border?.[0] };
}
