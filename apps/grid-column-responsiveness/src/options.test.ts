import {
    OFFSET_OPTIONS,
    SPAN_OPTIONS,
    hideToChoice,
    parseHide,
    parseOffset,
    parseOrder,
    parseSpan,
    toChoices,
} from './options';

describe('column options', () => {
    it('offers spans 1 to 12 and auto', () => {
        expect(SPAN_OPTIONS.map((option) => option.value)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 'auto']);
    });

    it('offers offsets 0 to 11 only: no 12 and no auto', () => {
        expect(OFFSET_OPTIONS.map((option) => option.value)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
        expect(OFFSET_OPTIONS[0]?.label).toBe('No offset');
        expect(OFFSET_OPTIONS[1]?.label).toBe('1 column');
    });
});

describe('parsers', () => {
    it('parses spans', () => {
        expect(parseSpan(undefined)).toBeUndefined();
        expect(parseSpan('auto')).toBe('auto');
        expect(parseSpan('6')).toBe(6);
    });

    it('keeps an offset of 0 distinct from "inherit"', () => {
        expect(parseOffset(undefined)).toBeUndefined();
        expect(parseOffset('0')).toBe(0);
    });

    it('parses visibility', () => {
        expect(parseHide(undefined)).toBeUndefined();
        expect(parseHide('hidden')).toBe(true);
        expect(parseHide('visible')).toBe(false);
    });

    it('round-trips visibility, keeping "shown again" distinct from "inherit"', () => {
        expect(hideToChoice(undefined)).toBeUndefined();
        expect(parseHide(hideToChoice(true))).toBe(true);
        expect(parseHide(hideToChoice(false))).toBe(false);
    });

    it('turns numeric option values into strings for the dropdown', () => {
        expect(toChoices(OFFSET_OPTIONS)[0]).toEqual({ value: '0', label: 'No offset' });
    });

    it.each([
        ['', undefined],
        ['   ', undefined],
        ['0', 0],
        ['3', 3],
        ['-1', -1],
        [' 12 ', 12],
    ])('parses order %j as %j', (raw, expected) => {
        expect(parseOrder(raw)).toBe(expected);
    });

    it.each(['-', '1.5', '1e3', 'abc', '1 2', '0x10', '+', 'Infinity'])('rejects order %j', (raw) => {
        expect(parseOrder(raw)).toBeNull();
    });
});
