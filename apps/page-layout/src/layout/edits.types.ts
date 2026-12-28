import type { IGridTracks, ILayoutValue } from '@custom-apps/types';

/** An item by its position in the list; `child` for an entry inside a group. */
export interface IItemPath {
    index: number;
    child?: number;
}

export type TAxis = 'columns' | 'rows';

/** The space between columns, or between rows. */
export type TGap = Extract<keyof IGridTracks, 'columnGap' | 'rowGap'>;

/** Columns as many as fit, or a list of them. */
export type TColumnsMode = 'repeat' | 'list';

/** An end of the pile of items that overlap. */
export type TPileEnd = 'front' | 'back';

/** What a grid says beside its columns and rows. */
export type TGridSetting = Exclude<keyof IGridTracks, TAxis>;

export type TEdge = 'left' | 'right' | 'top' | 'bottom';

/** How far an item may go: the grid's columns, and the rows that others use. */
export interface IBounds {
    columns: number;
    rows: number;
}

export type TValue = ILayoutValue | undefined;
