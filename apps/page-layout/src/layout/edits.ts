/**
 * Every change the editor makes. Each returns a new value and keeps it sparse:
 * only what was chosen is in it, and a layout with nothing in it is `undefined`.
 */
import { setResponsiveProperty } from '@custom-apps/shared/responsive';
import {
    LAYER_LIMIT,
    type IGridPlace,
    type IGridSelf,
    type IGridStand,
    type IGridTracks,
    type ILayoutValue,
    type TBreakpoint,
    type TGridAlign,
    type TGridFlow,
    type TGridLines,
    type TGridTrack,
    type TLayoutItem,
    type TResponsive,
} from '@custom-apps/types';

import type { IItemPath, TAxis, TEdge, IBounds, TColumnsMode, TPileEnd, TValue } from './edits.types';
import { isGroup, isOver, layersOf, placeIn, resolveBelow, resolveTracks } from './resolve';
import { equalShares, isRepeating, REPEAT } from './track';

const tidy = (grid: ILayoutValue['grid'], items: readonly TLayoutItem[]): TValue => {
    if (!grid && items.length === 0) return undefined;

    return { ...(grid && { grid }), ...(items.length > 0 && { items: [...items] }) };
};

const itemsOf = (value: TValue): TLayoutItem[] => value?.items ?? [];

const withItem = (value: TValue, index: number, change: (item: TLayoutItem) => TLayoutItem): TValue =>
    tidy(
        value?.grid,
        itemsOf(value).map((item, position) => (position === index ? change(item) : item)),
    );

/** An item with one of its responsive properties set, or without the key when nothing is left of it. */
const withKey = <TKey extends 'at' | 'self'>(item: TLayoutItem, key: TKey, stored: TLayoutItem[TKey]): TLayoutItem => {
    const next = { ...item };

    if (stored) {
        next[key] = stored;
    } else {
        delete next[key];
    }

    return next;
};

const withPlace = (item: TLayoutItem, breakpoint: TBreakpoint, place: IGridPlace | undefined): TLayoutItem => {
    const column = setResponsiveProperty<IGridPlace, 'column'>(item.at, breakpoint, 'column', place?.column);

    return withKey(item, 'at', setResponsiveProperty<IGridPlace, 'row'>(column, breakpoint, 'row', place?.row));
};

/** Sets an item's place at one screen size, or drops it (`undefined`) so it inherits again. */
export function setPlace(value: TValue, index: number, breakpoint: TBreakpoint, place: IGridPlace | undefined): TValue {
    return withItem(value, index, (item) => withPlace(item, breakpoint, place));
}

const clamp = (number: number, min: number, max: number): number => Math.min(Math.max(number, min), max);

/** Furthest line an end may reach: the last column line, or one new row. */
export const lastLine = (bounds: IBounds, axis: TAxis, current: TGridLines): number =>
    Math.max(axis === 'columns' ? bounds.columns + 1 : bounds.rows + 2, current[1]);

const shifted = (lines: TGridLines, by: number, last: number): TGridLines => {
    const span = lines[1] - lines[0];
    const start = clamp(lines[0] + by, 1, Math.max(1, last - span));

    return [start, start + span];
};

/** The place after moving by whole lines; the span is kept. */
export function movePlace(place: IGridPlace, columns: number, rows: number, bounds: IBounds): IGridPlace {
    return {
        column:
            columns === 0 ? place.column : shifted(place.column, columns, lastLine(bounds, 'columns', place.column)),
        row: rows === 0 ? place.row : shifted(place.row, rows, lastLine(bounds, 'rows', place.row)),
    };
}

/** The place after pulling one edge to a line. An item covers at least one track. */
export function resizePlace(place: IGridPlace, edge: TEdge, line: number, bounds: IBounds): IGridPlace {
    const key = edge === 'left' || edge === 'right' ? 'column' : 'row';
    const [start, end] = place[key];
    const lines: TGridLines =
        edge === 'left' || edge === 'top'
            ? [clamp(line, 1, end - 1), end]
            : [start, clamp(line, start + 1, lastLine(bounds, key === 'column' ? 'columns' : 'rows', place[key]))];

    return { ...place, [key]: lines };
}

/** Adds an entry at the end of the page, or of the group at `group`. */
export function addEntry(value: TValue, entry: string, group?: number): TValue {
    if (group === undefined) return tidy(value?.grid, [...itemsOf(value), { entry }]);

    return withItem(value, group, (item) => (isGroup(item) ? { ...item, items: [...item.items, { entry }] } : item));
}

export function addGroup(value: TValue): TValue {
    return tidy(value?.grid, [...itemsOf(value), { items: [] }]);
}

const without = <T>(list: readonly T[], index: number): T[] => list.filter((_, position) => position !== index);

export function removeItem(value: TValue, { index, child }: IItemPath): TValue {
    if (child === undefined) return tidy(value?.grid, without(itemsOf(value), index));

    return withItem(value, index, (item) => (isGroup(item) ? { ...item, items: without(item.items, child) } : item));
}

const swapped = <T>(list: readonly T[], from: number, to: number): T[] => {
    const next = [...list];
    const moving = next[from];
    const other = next[to];

    if (moving === undefined || other === undefined) return next;

    next[from] = other;
    next[to] = moving;

    return next;
};

/** Moves an item one step later (`1`, forward) or earlier (`-1`, back) in its list. */
export function orderItem(value: TValue, { index, child }: IItemPath, step: 1 | -1): TValue {
    if (child === undefined) return tidy(value?.grid, swapped(itemsOf(value), index, index + step));

    return withItem(value, index, (item) =>
        isGroup(item) ? { ...item, items: swapped(item.items, child, child + step) } : item,
    );
}

/** Sets one thing the grid says at one screen size, or drops it (`undefined`) so that it is inherited again. */
export function setGridSetting<TKey extends keyof IGridTracks>(
    value: TValue,
    breakpoint: TBreakpoint,
    key: TKey,
    setting: IGridTracks[TKey] | undefined,
): TValue {
    return tidy(
        setResponsiveProperty<IGridTracks, TKey>(
            value?.grid as TResponsive<IGridTracks> | undefined,
            breakpoint,
            key,
            setting,
        ),
        itemsOf(value),
    );
}

/** Sets what an item says about itself at one screen size, or drops it (`undefined`) so that it is inherited again. */
export function setSelf<TKey extends keyof IGridSelf>(
    value: TValue,
    index: number,
    breakpoint: TBreakpoint,
    key: TKey,
    setting: IGridSelf[TKey] | undefined,
): TValue {
    return withItem(value, index, (item) =>
        withKey(item, 'self', setResponsiveProperty<IGridSelf, TKey>(item.self, breakpoint, key, setting)),
    );
}

/** The grid's word for each of an item's own. */
export const ITEMS_ALIGN = { justify: 'justifyItems', align: 'alignItems' } as const;

/**
 * Says where items stand at one screen size. Stored only where it is not what that screen would hold
 * anyway, so choosing what is inherited takes the screen's own word back.
 */
export function alignItems(value: TValue, breakpoint: TBreakpoint, key: keyof IGridStand, align: TGridAlign): TValue {
    const setting = ITEMS_ALIGN[key];
    const inherited = resolveBelow<IGridTracks>(value?.grid, breakpoint)[setting] ?? 'stretch';

    return setGridSetting(value, breakpoint, setting, align === inherited ? undefined : align);
}

/** Says how items without a place fill the grid at one screen size. Stored only where it is not what the screen would do anyway. */
export function setFlow(value: TValue, breakpoint: TBreakpoint, flow: TGridFlow): TValue {
    const inherited = resolveBelow<IGridTracks>(value?.grid, breakpoint).flow ?? 'row';

    return setGridSetting(value, breakpoint, 'flow', flow === inherited ? undefined : flow);
}

/** One word of an item about itself, stored only where it is not what the item would do anyway (`usual`, unless a smaller screen says). */
const setOwn = <TKey extends keyof IGridSelf>(
    value: TValue,
    index: number,
    breakpoint: TBreakpoint,
    key: TKey,
    setting: NonNullable<IGridSelf[TKey]>,
    usual: NonNullable<IGridSelf[TKey]>,
): TValue => {
    const inherited = resolveBelow<IGridSelf>(itemsOf(value)[index]?.self, breakpoint)[key] ?? usual;

    return setSelf(value, index, breakpoint, key, setting === inherited ? undefined : setting);
};

/** Says where one item stands. Without a word of its own it stands where the grid says. */
export function alignItem(
    value: TValue,
    index: number,
    breakpoint: TBreakpoint,
    key: keyof IGridStand,
    align: TGridAlign,
): TValue {
    const usual = resolveTracks(value?.grid, breakpoint)[ITEMS_ALIGN[key]] ?? 'stretch';

    return setOwn(value, index, breakpoint, key, align, usual);
}

/** Sets an item's layer at one screen size. */
export function setLayer(value: TValue, index: number, breakpoint: TBreakpoint, layer: number): TValue {
    return setOwn(value, index, breakpoint, 'layer', layer, 0);
}

/** The stored name of how many tracks an item covers where the grid places it. */
export const SPAN_OF = { columns: 'spanColumns', rows: 'spanRows' } as const;

/** Says how many columns or rows an item covers where the grid places it. */
export function setSpan(value: TValue, index: number, breakpoint: TBreakpoint, axis: TAxis, count: number): TValue {
    return setOwn(value, index, breakpoint, SPAN_OF[axis], count, 1);
}

/**
 * Puts an item over every other one, or under them, with the nearest layer that does it. The same value
 * comes back when the item is there already, or when no layer within the limits would put it there.
 */
export function raise(value: TValue, index: number, breakpoint: TBreakpoint, to: TPileEnd): TValue {
    const layers = layersOf(itemsOf(value), breakpoint);
    const others = layers.flatMap((_, position) => (position === index ? [] : [position]));

    /** Whether the item would be at that end of the pile if it lay on `layer`. */
    const isBeyond = (layer: number): boolean => {
        const pile = layers.map((other, position) => (position === index ? layer : other));

        return others.every((other) => (to === 'front' ? isOver(pile, index, other) : isOver(pile, other, index)));
    };

    if (others.length === 0 || isBeyond(layers[index]!)) return value;

    // The layer of the one at that end is enough when the list already puts this item past it
    const rest = others.map((other) => layers[other]!);
    const end = to === 'front' ? Math.max(...rest) : Math.min(...rest);
    const layer = isBeyond(end) ? end : end + (to === 'front' ? 1 : -1);

    return Math.abs(layer) > LAYER_LIMIT ? value : setLayer(value, index, breakpoint, layer);
}

/**
 * Makes the columns as many as fit, or a list again. A screen that would have them that way anyway
 * (a smaller one says so) only drops its own word; a list otherwise starts from `count` equal shares.
 */
export function setColumnsMode(value: TValue, breakpoint: TBreakpoint, mode: TColumnsMode, count: number): TValue {
    const inherited = resolveBelow<IGridTracks>(value?.grid, breakpoint).columns;
    const isSame = inherited !== undefined && isRepeating(inherited) === (mode === 'repeat');
    const fresh = mode === 'repeat' ? REPEAT : equalShares(Math.max(1, count));

    return setGridSetting(value, breakpoint, 'columns', isSame ? undefined : fresh);
}

/** `tracks` is the list as it stands on screen, so an inherited or implied one can be edited. */
export function addTrack(value: TValue, breakpoint: TBreakpoint, axis: TAxis, tracks: readonly TGridTrack[]): TValue {
    return setGridSetting(value, breakpoint, axis, [...tracks, 1]);
}

/** Gives one column or row another size. */
export function setTrack(
    value: TValue,
    breakpoint: TBreakpoint,
    axis: TAxis,
    tracks: readonly TGridTrack[],
    index: number,
    track: TGridTrack,
): TValue {
    return setGridSetting(
        value,
        breakpoint,
        axis,
        tracks.map((current, position) => (position === index ? track : current)),
    );
}

/**
 * Removes the last column or row. Items placed past it move in by one line at this
 * screen size, or the track would come straight back. Removing the only listed row
 * drops the list: rows are as tall as their content again.
 */
export function removeTrack(
    value: TValue,
    breakpoint: TBreakpoint,
    axis: TAxis,
    tracks: readonly TGridTrack[],
): TValue {
    const removed = tracks.length;
    const next = tracks.slice(0, -1);

    if (next.length === 0) return setGridSetting(value, breakpoint, axis, undefined);

    const key = axis === 'columns' ? 'column' : 'row';
    const grid = resolveTracks(value?.grid, breakpoint);
    const items = itemsOf(value).map((item) => {
        // Where columns repeat no place holds: one stored here would only show up on a larger screen
        const place = placeIn(grid, item, breakpoint);

        if (!place || place[key][1] <= removed) return item;

        const [start, end] = place[key].map((line) => (line > removed ? line - 1 : line)) as TGridLines;
        const lines: TGridLines = start < end ? [start, end] : [end - 1, end];

        return withPlace(item, breakpoint, { ...place, [key]: lines });
    });

    return setGridSetting(tidy(value?.grid, items), breakpoint, axis, next);
}
