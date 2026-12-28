import type { IGridPlace, IGridTracks, TBreakpoint, TGridTrack, TLayoutItem } from '@custom-apps/types';

import type { IEntrySource } from '../entries.types';
import type { IBounds, IItemPath, TAxis } from '../layout/edits.types';
import type { IGridMeasure } from '../useGridMeasure.types';

export interface ICanvasProps {
    breakpoint: TBreakpoint;
    tracks: IGridTracks;
    /** The columns and rows whose size can be changed from the edge of the canvas: rows only once they are listed. */
    sizes: Readonly<Record<TAxis, readonly TGridTrack[]>>;
    items: readonly TLayoutItem[];
    /** Where each item stands, stored or chosen by the grid. */
    places: readonly (IGridPlace | undefined)[];
    bounds: IBounds;
    measure: IGridMeasure | undefined;
    grid: HTMLDivElement | null;
    gridRef: (grid: HTMLDivElement | null) => void;
    entries: IEntrySource;
    selection: IItemPath | undefined;
    isDisabled: boolean;
    onSelect: (selection: IItemPath | undefined) => void;
    onPlace: (index: number, place: IGridPlace) => void;
    onTrack: (axis: TAxis, index: number, track: TGridTrack) => void;
    onRemove: (path: IItemPath) => void;
}
