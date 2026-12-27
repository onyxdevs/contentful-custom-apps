import { GRID_COLUMNS, type TColumnOffset, type TColumnSpan } from '@custom-apps/types';

const FRACTIONS: Readonly<Record<number, string>> = {
    1: '1/12',
    2: '1/6',
    3: '1/4',
    4: '1/3',
    5: '5/12',
    6: '1/2',
    7: '7/12',
    8: '2/3',
    9: '3/4',
    10: '5/6',
    11: '11/12',
    12: 'full width',
};

const columns = (count: number): string => `${count} ${count === 1 ? 'column' : 'columns'}`;

export const SPAN_OPTIONS: readonly { value: TColumnSpan; label: string }[] = [
    ...Array.from({ length: GRID_COLUMNS }, (_, index) => {
        const span = (index + 1) as Exclude<TColumnSpan, 'auto'>;

        return { value: span, label: `${columns(span)} – ${FRACTIONS[span]}` };
    }),
    { value: 'auto', label: 'Auto (fit content)' },
];

/** An offset of 12 would push the column out of the row, so offsets stop at 11. */
export const OFFSET_OPTIONS: readonly { value: TColumnOffset; label: string }[] = Array.from(
    { length: GRID_COLUMNS },
    (_, index) => ({
        value: index as TColumnOffset,
        label: index === 0 ? 'No offset' : columns(index),
    }),
);

export const VISIBILITY_OPTIONS: readonly { value: 'visible' | 'hidden'; label: string }[] = [
    { value: 'visible', label: 'Visible' },
    { value: 'hidden', label: 'Hidden' },
];

/** Dropdowns work with strings: these turn the stored values into option values and back. */
export const toChoices = <TValue extends string | number>(
    options: readonly { value: TValue; label: string }[],
): { value: string; label: string }[] => options.map(({ value, label }) => ({ value: String(value), label }));

export const parseSpan = (choice: string | undefined): TColumnSpan | undefined => {
    if (choice === undefined) return undefined;

    return choice === 'auto' ? 'auto' : (Number(choice) as TColumnSpan);
};

export const parseOffset = (choice: string | undefined): TColumnOffset | undefined =>
    choice === undefined ? undefined : (Number(choice) as TColumnOffset);

export const parseHide = (choice: string | undefined): boolean | undefined =>
    choice === undefined ? undefined : choice === 'hidden';

export const hideToChoice = (hide: boolean | undefined): string | undefined => {
    if (hide === undefined) return undefined;

    return hide ? 'hidden' : 'visible';
};

/**
 * Parses the order input. Returns `undefined` for an empty input (inherit) and
 * `null` for text that is not a whole number, which must not be stored.
 */
export const parseOrder = (raw: string): number | undefined | null => {
    const text = raw.trim();

    if (text === '') return undefined;

    return /^-?\d+$/.test(text) ? Number(text) : null;
};
