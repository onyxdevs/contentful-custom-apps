/** From pixels to grid lines. `lines` holds the offset of every line, the first one at 0. */
import type { IGridPlace, TGridLines } from '@custom-apps/types';

import type { IRect } from './geometry.types';

/** Line offsets from a computed `grid-template-*` value such as `"200px 100px"`. */
export function toLines(template: string, size: number): number[] {
    const tracks = template.split(' ').map(Number.parseFloat).filter(Number.isFinite);

    if (tracks.length === 0) return [0, size];

    return tracks.reduce<number[]>((lines, track) => [...lines, lines.at(-1)! + track], [0]);
}

const nearest = (lines: readonly number[], position: number): number =>
    lines.reduce(
        (best, line, index) => (Math.abs(line - position) < Math.abs(lines[best]! - position) ? index : best),
        0,
    );

/** The grid line (counted from 1) closest to a position. */
export const lineAt = (lines: readonly number[], position: number): number => nearest(lines, position) + 1;

/** The track (counted from 0) a position falls in. */
export const trackAt = (lines: readonly number[], position: number): number =>
    // Lines ascend, so the ones at or before the position are the first ones
    Math.max(0, lines.slice(0, -1).filter((line) => line <= position).length - 1);

// Empty tracks of no height put two lines on one spot: an area starts at the later one and ends at the earlier
const spanAt = (lines: readonly number[], from: number, to: number): TGridLines => {
    const start = Math.max(0, lines.filter((line) => line <= from + 1).length - 1);
    const end = lines.findIndex((line) => line >= to - 1);

    return [start + 1, Math.max(start + 1, end) + 1];
};

/** The place an area occupies, read back from where the browser put it. */
export function placeOf(rect: IRect, columns: readonly number[], rows: readonly number[]): IGridPlace | undefined {
    if (rect.width === 0 && rect.height === 0) return undefined;

    return {
        column: spanAt(columns, rect.left, rect.left + rect.width),
        row: spanAt(rows, rect.top, rect.top + rect.height),
    };
}
