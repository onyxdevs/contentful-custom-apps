/** What an item may say about itself, checked the same way for a stored value and for what is typed. */
import { LAYER_LIMIT, SPAN_LIMIT } from '@custom-apps/types';

export const isLayer = (value: unknown): value is number =>
    Number.isInteger(value) && Math.abs(value as number) <= LAYER_LIMIT;

export const isSpan = (value: unknown): value is number =>
    Number.isInteger(value) && (value as number) >= 1 && (value as number) <= SPAN_LIMIT;

/** What someone typed, as a whole number that `check` takes. `undefined` when it is none yet. */
export const parseWhole = (text: string, check: (value: unknown) => value is number): number | undefined =>
    text.trim() !== '' && check(Number(text)) ? Number(text) : undefined;
