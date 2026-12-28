import type { PointerEvent as ReactPointerEvent } from 'react';

import type { IGridPlace } from '@custom-apps/types';

import type { IBounds, TEdge } from '../layout/edits.types';
import type { IGridMeasure } from '../useGridMeasure.types';

export interface IPress {
    index: number;
    /** Absent for a move. */
    edge?: TEdge;
    /** Absent when the item cannot be dragged. */
    origin?: IGridPlace;
    x: number;
    y: number;
    isDrag: boolean;
    target?: IGridPlace;
    onDragStart?: () => void;
    onClick?: () => void;
}

export interface IDragOptions {
    grid: HTMLElement | null;
    measure: IGridMeasure | undefined;
    bounds: IBounds;
    /** Called once, when a drag ends somewhere new. */
    onPlace: (index: number, place: IGridPlace) => void;
}

export interface IDrag {
    /**
     * The item being dragged and where it will land. `offset` is how far the pointer has carried a
     * moved item, in pixels. A resize has `pull` in its place: the edge held, and how far the pointer
     * has taken it, to the right or down.
     */
    preview?: {
        index: number;
        place: IGridPlace;
        offset?: { x: number; y: number };
        pull?: { edge: TEdge; by: number };
    };
    press: (event: ReactPointerEvent, press: Omit<IPress, 'x' | 'y' | 'isDrag' | 'target'>) => void;
    /** Forgets the press: nothing is written. */
    cancel: () => void;
}
