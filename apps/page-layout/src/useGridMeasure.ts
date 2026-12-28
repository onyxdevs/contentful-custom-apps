import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { toLines } from './layout/geometry';
import type { IGridMeasure } from './useGridMeasure.types';

/** Reads the tracks and areas the browser computed for the grid, again whenever they can have changed. */
export function useGridMeasure(grid: HTMLElement | null): IGridMeasure | undefined {
    const [measure, setMeasure] = useState<IGridMeasure>();
    const last = useRef('');

    const read = useCallback((): void => {
        if (!grid) return;

        const style = window.getComputedStyle(grid);
        const next: IGridMeasure = {
            columns: toLines(style.gridTemplateColumns, grid.offsetWidth),
            rows: toLines(style.gridTemplateRows, grid.offsetHeight),
            areas: Array.from(grid.children as HTMLCollectionOf<HTMLElement>, (cell) => ({
                left: cell.offsetLeft,
                top: cell.offsetTop,
                width: cell.offsetWidth,
                height: cell.offsetHeight,
            })),
        };
        const text = JSON.stringify(next);

        if (text !== last.current) {
            last.current = text;
            setMeasure(next);
        }
    }, [grid]);

    useLayoutEffect(read);

    useEffect(() => {
        if (!grid || typeof ResizeObserver === 'undefined') return undefined;

        const observer = new ResizeObserver(read);

        observer.observe(grid);

        return (): void => observer.disconnect();
    }, [grid, read]);

    return measure;
}
