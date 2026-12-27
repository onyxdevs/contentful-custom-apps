import type { ITableValue } from '@custom-apps/types';

type TRows = string[][];

/** Pads short rows with empty cells so every row is as long as the longest one. */
export const toRectangle = (rows: readonly (readonly string[])[]): TRows => {
    const width = Math.max(0, ...rows.map((row) => row.length));

    return rows.map((row) => [...row, ...Array<string>(width - row.length).fill('')]);
};

export const columnCount = (rows: TRows): number => rows[0]?.length ?? 0;

export const addRow = (rows: TRows): TRows => [...rows, Array<string>(Math.max(1, columnCount(rows))).fill('')];

export const addColumn = (rows: TRows): TRows => rows.map((row) => [...row, '']);

export const removeRow = (rows: TRows, rowIndex: number): TRows => rows.filter((_, index) => index !== rowIndex);

export const removeColumn = (rows: TRows, columnIndex: number): TRows =>
    rows.map((row) => row.filter((_, index) => index !== columnIndex));

/** Inserts a copy of the row directly below it. */
export const duplicateRow = (rows: TRows, rowIndex: number): TRows => {
    const source = rows[rowIndex];

    return source ? [...rows.slice(0, rowIndex + 1), [...source], ...rows.slice(rowIndex + 1)] : rows;
};

export const setCell = (rows: TRows, rowIndex: number, columnIndex: number, text: string): TRows =>
    rows.map((row, index) =>
        index === rowIndex ? row.map((cell, cellIndex) => (cellIndex === columnIndex ? text : cell)) : row,
    );

export const rowHasContent = (rows: TRows, rowIndex: number): boolean => (rows[rowIndex] ?? []).some(Boolean);

export const columnHasContent = (rows: TRows, columnIndex: number): boolean =>
    rows.some((row) => Boolean(row[columnIndex]));

/**
 * Builds the value to store. A table without rows or columns is stored as
 * nothing at all, so an emptied table leaves the field empty.
 */
export const toTableValue = (
    rows: TRows,
    headers: Pick<ITableValue, 'headerRow' | 'headerColumn'>,
): ITableValue | undefined =>
    rows.length === 0 || columnCount(rows) === 0
        ? undefined
        : { rows, headerRow: headers.headerRow, headerColumn: headers.headerColumn };

export type TParsedTable = { rows: TRows; error?: undefined } | { rows?: undefined; error: string };

const parseJsonRows = (text: string): TParsedTable => {
    let data: unknown;

    try {
        data = JSON.parse(text);
    } catch {
        return { error: 'This looks like JSON but could not be read. Check for a missing bracket or quote.' };
    }

    // Accept both the bare rows and a whole stored value: { "rows": [...] }
    const candidate = Array.isArray(data) ? data : (data as { rows?: unknown } | null)?.rows;

    if (!Array.isArray(candidate) || !candidate.every(Array.isArray)) {
        return { error: 'Expected a list of rows, for example [["Name", "Price"], ["Tea", "3"]].' };
    }

    const rows: TRows = [];

    for (const row of candidate as unknown[][]) {
        const cells: string[] = [];

        for (const cell of row) {
            if (cell === null) {
                cells.push('');
            } else if (typeof cell === 'string' || typeof cell === 'number' || typeof cell === 'boolean') {
                cells.push(String(cell));
            } else {
                return { error: 'Every cell must be text or a number.' };
            }
        }

        rows.push(cells);
    }

    return { rows };
};

/**
 * Reads pasted table data: either JSON rows (what the copy button produces) or
 * cells copied from a spreadsheet, which arrive as tab-separated lines.
 * Rows of different lengths are padded so the result is always rectangular.
 */
export const parsePastedTable = (input: string): TParsedTable => {
    const text = input.trim();

    if (text === '') {
        return { error: 'Paste some table data first.' };
    }

    const parsed: TParsedTable =
        text.startsWith('[') || text.startsWith('{')
            ? parseJsonRows(text)
            : { rows: text.split(/\r\n|\r|\n/).map((line) => line.split('\t')) };

    if (parsed.error !== undefined) {
        return parsed;
    }

    const rows = toRectangle(parsed.rows);

    return rows.length === 0 || columnCount(rows) === 0 ? { error: 'The pasted table has no cells.' } : { rows };
};
