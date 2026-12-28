/** Tells a stored layout from any other JSON a field may already hold. */
import { BREAKPOINTS, GRID_ALIGNS, GRID_FLOWS, GRID_REPEATS, type ILayoutValue } from '@custom-apps/types';

import type { TCheck } from './isLayout.types';
import { isLeastWidth, isLength } from './length';
import { isLayer, isSpan } from './self';
import { isTrack } from './track';

/** A plain object with no keys beyond `shape`, each one that is present passing its check. */
const isShape = (value: unknown, shape: Readonly<Record<string, TCheck>>): value is Record<string, unknown> =>
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.entries(value).every(([key, property]) => Object.hasOwn(shape, key) && shape[key]!(property));

const isListOf =
    (check: TCheck): TCheck =>
    (value) =>
        Array.isArray(value) && value.every(check);

const isResponsive =
    (check: TCheck): TCheck =>
    (value) =>
        isShape(value, Object.fromEntries(BREAKPOINTS.map((breakpoint) => [breakpoint, check])));

const isOneOf =
    (list: readonly unknown[]): TCheck =>
    (value) =>
        list.includes(value);

const isAlign = isOneOf(GRID_ALIGNS);

const isRepeat: TCheck = (value) =>
    isShape(value, { repeat: isOneOf(GRID_REPEATS), min: isLeastWidth }) && 'repeat' in value && 'min' in value;

const isFlow = isOneOf(GRID_FLOWS);

const isTracksList: TCheck = (value) => isListOf(isTrack)(value) && (value as unknown[]).length > 0;

const isLines: TCheck = (value) =>
    Array.isArray(value) &&
    value.length === 2 &&
    value.every((line) => Number.isInteger(line) && line >= 1) &&
    value[0] < value[1];

const isTracks: TCheck = (value) =>
    isShape(value, {
        columns: (columns) => isTracksList(columns) || isRepeat(columns),
        rows: isTracksList,
        columnGap: isLength,
        rowGap: isLength,
        justifyItems: isAlign,
        alignItems: isAlign,
        flow: isFlow,
    });

const isSelf: TCheck = (value) =>
    isShape(value, { justify: isAlign, align: isAlign, layer: isLayer, spanColumns: isSpan, spanRows: isSpan });

const isPlace: TCheck = (value) =>
    isShape(value, { column: isLines, row: isLines }) && 'column' in value && 'row' in value;

const isEntryId: TCheck = (value) => typeof value === 'string' && value !== '';

const isGroupEntry: TCheck = (value) => isShape(value, { entry: isEntryId }) && 'entry' in value;

const isItem: TCheck = (value) =>
    (isShape(value, { entry: isEntryId, at: isResponsive(isPlace), self: isResponsive(isSelf) }) && 'entry' in value) ||
    (isShape(value, { items: isListOf(isGroupEntry), at: isResponsive(isPlace), self: isResponsive(isSelf) }) &&
        'items' in value);

export function isLayout(value: unknown): value is ILayoutValue {
    return isShape(value, { grid: isResponsive(isTracks), items: isListOf(isItem) });
}
