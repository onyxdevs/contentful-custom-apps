import type { IRect } from './layout/geometry.types';

export interface IGridMeasure {
    /** Offset of every column line, in pixels from the grid's left edge. */
    columns: number[];
    rows: number[];
    /** The area of each item, in list order. */
    areas: IRect[];
}
