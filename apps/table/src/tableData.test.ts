import {
    addColumn,
    addRow,
    duplicateRow,
    parsePastedTable,
    removeColumn,
    removeRow,
    setCell,
    toRectangle,
    toTableValue,
} from './tableData';

const rows = [
    ['a', 'b'],
    ['c', 'd'],
];

describe('table operations', () => {
    it('adds a row as wide as the table, or one cell wide when the table is empty', () => {
        expect(addRow(rows)).toEqual([...rows, ['', '']]);
        expect(addRow([])).toEqual([['']]);
    });

    it('adds a column to every row', () => {
        expect(addColumn(rows)).toEqual([
            ['a', 'b', ''],
            ['c', 'd', ''],
        ]);
    });

    it('removes the right row and column', () => {
        expect(removeRow(rows, 0)).toEqual([['c', 'd']]);
        expect(removeColumn(rows, 0)).toEqual([['b'], ['d']]);
    });

    it('duplicates a row directly below the original, as an independent copy', () => {
        const result = duplicateRow(rows, 0);

        expect(result).toEqual([
            ['a', 'b'],
            ['a', 'b'],
            ['c', 'd'],
        ]);
        expect(result[1]).not.toBe(result[0]);
    });

    it('sets one cell without touching the input', () => {
        expect(setCell(rows, 1, 0, 'x')).toEqual([
            ['a', 'b'],
            ['x', 'd'],
        ]);
        expect(rows[1]).toEqual(['c', 'd']);
    });

    it('pads uneven rows into a rectangle', () => {
        expect(toRectangle([['a'], ['b', 'c', 'd'], []])).toEqual([
            ['a', '', ''],
            ['b', 'c', 'd'],
            ['', '', ''],
        ]);
    });

    it('stores nothing for a table without rows or without columns', () => {
        const headers = { headerRow: true, headerColumn: false };

        expect(toTableValue([], headers)).toBeUndefined();
        expect(toTableValue([[], []], headers)).toBeUndefined();
        expect(toTableValue([['a']], headers)).toEqual({ rows: [['a']], headerRow: true, headerColumn: false });
    });
});

describe('parsePastedTable', () => {
    it('reads JSON rows', () => {
        expect(parsePastedTable(' [["a","b"],["c","d"]] ')).toEqual({ rows });
    });

    it('reads a whole stored value', () => {
        expect(parsePastedTable('{"rows":[["a","b"],["c","d"]],"headerRow":true}')).toEqual({ rows });
    });

    it('reads cells copied from a spreadsheet (tab-separated, any line ending)', () => {
        expect(parsePastedTable('a\tb\r\nc\td')).toEqual({ rows });
        expect(parsePastedTable('a\tb\nc\td\n')).toEqual({ rows });
    });

    it('keeps commas and empty cells in spreadsheet data', () => {
        expect(parsePastedTable('Tea, green\t\t3')).toEqual({ rows: [['Tea, green', '', '3']] });
    });

    it('pads uneven rows instead of storing a ragged table', () => {
        expect(parsePastedTable('[["a"],["b","c"]]')).toEqual({
            rows: [
                ['a', ''],
                ['b', 'c'],
            ],
        });
    });

    it('turns numbers, booleans and null into text', () => {
        expect(parsePastedTable('[[1, true, null, "x"]]')).toEqual({ rows: [['1', 'true', '', 'x']] });
    });

    it.each([
        ['', /Paste some table data/],
        ['   ', /Paste some table data/],
        ['[["a"', /could not be read/],
        ['["a","b"]', /list of rows/],
        ['{"matrix":[["a"]]}', /list of rows/],
        ['[[{"a":1}]]', /text or a number/],
        ['[[["nested"]]]', /text or a number/],
        ['[]', /no cells/],
        ['[[],[]]', /no cells/],
    ])('rejects %j', (input, message) => {
        const result = parsePastedTable(input);

        expect(result.rows).toBeUndefined();
        expect(result.error).toMatch(message);
    });
});
