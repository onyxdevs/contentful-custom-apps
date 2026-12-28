/** What applies at one screen size: a value set at a breakpoint holds until a larger one sets its own. */
import {
    BREAKPOINTS,
    type IGridPlace,
    type IGridSelf,
    type IGridTracks,
    type TBreakpoint,
    type TLayoutItem,
    type TResponsive,
} from '@custom-apps/types';

const upTo = (breakpoint: TBreakpoint): readonly TBreakpoint[] =>
    BREAKPOINTS.slice(0, BREAKPOINTS.indexOf(breakpoint) + 1);

/** What holds at a screen size when each property inherits by itself. */
const resolveEach = <TValue extends object>(
    responsive: TResponsive<TValue> | undefined,
    names: readonly TBreakpoint[],
): Partial<TValue> => names.reduce<Partial<TValue>>((held, name) => ({ ...held, ...responsive?.[name] }), {});

/** What a screen size would hold if it said nothing itself: what the smaller ones say. */
export function resolveBelow<TValue extends object>(
    responsive: TResponsive<TValue> | undefined,
    breakpoint: TBreakpoint,
): Partial<TValue> {
    return resolveEach(responsive, upTo(breakpoint).slice(0, -1));
}

/** Columns, rows, each gap and where items stand inherit separately. */
export function resolveTracks(grid: TResponsive<IGridTracks> | undefined, breakpoint: TBreakpoint): IGridTracks {
    return resolveEach(grid, upTo(breakpoint));
}

/** What an item says about itself at a screen size. */
export function resolveSelf(self: TResponsive<IGridSelf> | undefined, breakpoint: TBreakpoint): IGridSelf {
    return resolveEach(self, upTo(breakpoint));
}

/** The breakpoint whose place applies at `breakpoint`, if the item has one there. */
export function placeSource(at: TResponsive<IGridPlace> | undefined, breakpoint: TBreakpoint): TBreakpoint | undefined {
    return upTo(breakpoint)
        .filter((name) => at?.[name])
        .at(-1);
}

export function resolvePlace(at: TResponsive<IGridPlace> | undefined, breakpoint: TBreakpoint): IGridPlace | undefined {
    const source = placeSource(at, breakpoint);

    return source && at?.[source];
}

/**
 * The smaller breakpoint an item would inherit from if its own place at `breakpoint`
 * were dropped. `undefined` when it has no place of its own or nothing to fall back to.
 */
export function fallbackSource(
    at: TResponsive<IGridPlace> | undefined,
    breakpoint: TBreakpoint,
): TBreakpoint | undefined {
    if (!at?.[breakpoint]) return undefined;

    return upTo(breakpoint)
        .slice(0, -1)
        .filter((name) => at[name])
        .at(-1);
}

const crosses = (a: [number, number], b: [number, number]): boolean => a[0] < b[1] && b[0] < a[1];

export const isOverlapping = (a: IGridPlace, b: IGridPlace): boolean =>
    crosses(a.column, b.column) && crosses(a.row, b.row);

/**
 * The place that holds for an item at a screen size, in the grid as it is there (`resolveTracks`). Columns that are as many as fit have no lines to
 * name, so there no place holds and the grid places every item.
 */
export function placeIn({ columns }: IGridTracks, item: TLayoutItem, breakpoint: TBreakpoint): IGridPlace | undefined {
    return columns !== undefined && !Array.isArray(columns) ? undefined : resolvePlace(item.at, breakpoint);
}

/** The layer each item lies on at one screen size. */
export const layersOf = (items: readonly TLayoutItem[], breakpoint: TBreakpoint): number[] =>
    items.map((item) => resolveSelf(item.self, breakpoint).layer ?? 0);

/** Whether the item at `index` lies over the one at `other` where they overlap: the higher layer, or the later of one layer. */
export const isOver = (layers: readonly number[], index: number, other: number): boolean =>
    layers[index]! > layers[other]! || (layers[index] === layers[other] && index > other);

export const isGroup = (item: TLayoutItem): item is Extract<TLayoutItem, { items: unknown }> => 'items' in item;
