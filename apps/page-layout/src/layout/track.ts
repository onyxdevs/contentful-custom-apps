/**
 * The size of one column or row. A number is a share of the space that is left (`3` is `3fr`); a
 * string is any other size CSS grid knows a track by: `auto`, a length, or `minmax(…, …)`.
 */
import type { IGridRepeat, IGridTracks, TGridTrack } from '@custom-apps/types';

import { isLength } from './length';
import type { TTrackParts, TTrackKind } from './track.types';

const KEYWORDS: readonly string[] = ['auto', 'min-content', 'max-content'];
const NUMBER = /^(?:\d+\.?\d*|\.\d+)$/;
const RANGE = /^minmax\(\s*([^\s,]+)\s*,\s*([^\s,]+)\s*\)$/;

const isShare = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value > 0;

/** `2fr`: a share as CSS writes it, which only the larger end of a range may be. */
const isFlex = (text: string): boolean =>
    text.endsWith('fr') && NUMBER.test(text.slice(0, -2)) && Number.parseFloat(text) > 0;

const isSmallest = (text: string): boolean => isLength(text) || KEYWORDS.includes(text);

const isLargest = (text: string): boolean => isSmallest(text) || isFlex(text);

/** The two ends of `minmax(a, b)`, when both are sizes it takes. */
const rangeOf = (text: string): [string, string] | undefined => {
    const [, smallest, largest] = RANGE.exec(text) ?? [];

    return smallest !== undefined && largest !== undefined && isSmallest(smallest) && isLargest(largest)
        ? [smallest, largest]
        : undefined;
};

export const toRange = (smallest: string, largest: string): string => `minmax(${smallest}, ${largest})`;

/** As stored: a range is written one way only, `minmax(a, b)`. */
export const isTrack = (value: unknown): value is TGridTrack => {
    if (typeof value !== 'string') return isShare(value);

    const range = rangeOf(value);

    return isSmallest(value) || (range !== undefined && toRange(...range) === value);
};

/** Whether the columns are as many as fit, and not a list. */
export const isRepeating = (columns: IGridTracks['columns']): columns is IGridRepeat =>
    columns !== undefined && !Array.isArray(columns);

/** The listed columns, when they are a list. */
export const listedColumns = (columns: IGridTracks['columns']): TGridTrack[] | undefined =>
    isRepeating(columns) ? undefined : columns;

/** `count` tracks that share the space equally. */
export const equalShares = (count: number): TGridTrack[] => Array.from({ length: count }, () => 1);

/** What a page starts from when its columns are first made as many as fit. */
export const REPEAT: IGridRepeat = { repeat: 'auto-fit', min: '240px' };

/** What someone typed, as a track: `2` is a share, `300px` a size. `undefined` when it is neither yet. */
export function parseTrack(text: string): TGridTrack | undefined {
    const typed = text.trim();

    if (NUMBER.test(typed)) return Number(typed) > 0 ? Number(typed) : undefined;

    const range = rangeOf(typed);

    if (range) return toRange(...range);

    return isSmallest(typed) ? typed : undefined;
}

/** A track as the editor's controls hold it: its kind, and the text of each box that kind has. */
export function trackParts(track: TGridTrack): TTrackParts {
    if (typeof track === 'number') return { kind: 'share', share: String(track) };

    const range = rangeOf(track);

    if (range) return { kind: 'range', smallest: range[0], largest: range[1] };

    return KEYWORDS.includes(track) ? { kind: 'content', keyword: track } : { kind: 'fixed', length: track };
}

/** What a track becomes when it is turned into another kind. */
export const TRACK_OF_KIND: Readonly<Record<TTrackKind, TGridTrack>> = {
    share: 1,
    content: 'auto',
    fixed: '200px',
    range: 'minmax(200px, 1fr)',
};

/** How a track is named on the canvas: `3fr`, `auto`, `300px`. */
export const trackLabel = (track: TGridTrack): string => (typeof track === 'number' ? `${track}fr` : track);
