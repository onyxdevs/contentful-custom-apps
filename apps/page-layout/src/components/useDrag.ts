import { useEffect, useRef, useState } from 'react';

import { movePlace, resizePlace } from '../layout/edits';
import { lineAt, trackAt } from '../layout/geometry';
import type { IPress, IDragOptions, IDrag } from './useDrag.types';

/** Height of the area under the last row where a drag makes a new one. */
export const NEW_ROW_HEIGHT = 48;

/** Pointer travel, in pixels, from which a press is a drag and no longer a click. */
const DRAG_FROM = 4;

export function useDrag(options: IDragOptions): IDrag {
    const [preview, setPreview] = useState<IDrag['preview']>();
    const [isPressed, setIsPressed] = useState(false);
    const current = useRef<IPress | undefined>(undefined);
    const latest = useRef(options);

    latest.current = options;

    const end = (): void => {
        current.current = undefined;
        setPreview(undefined);
        setIsPressed(false);
    };

    useEffect(() => {
        if (!isPressed) return undefined;

        const move = (event: PointerEvent): void => {
            const press = current.current;
            const { grid, measure, bounds } = latest.current;

            if (!press?.origin || !grid || !measure) return;

            if (!press.isDrag && Math.hypot(event.clientX - press.x, event.clientY - press.y) < DRAG_FROM) return;

            if (!press.isDrag) press.onDragStart?.();

            press.isDrag = true;

            const box = grid.getBoundingClientRect();
            const x = event.clientX - box.left;
            const y = event.clientY - box.top;
            const startX = press.x - box.left;
            const startY = press.y - box.top;
            const rows = [...measure.rows, measure.rows.at(-1)! + NEW_ROW_HEIGHT];

            if (press.edge) {
                const isColumn = press.edge === 'left' || press.edge === 'right';
                const line = lineAt(isColumn ? measure.columns : rows, isColumn ? x : y);

                press.target = resizePlace(press.origin, press.edge, line, bounds);
            } else {
                press.target = movePlace(
                    press.origin,
                    trackAt(measure.columns, x) - trackAt(measure.columns, startX),
                    trackAt(rows, y) - trackAt(rows, startY),
                    bounds,
                );
            }

            setPreview({
                index: press.index,
                place: press.target,
                ...(press.edge
                    ? {
                          pull: {
                              edge: press.edge,
                              by:
                                  press.edge === 'left' || press.edge === 'right'
                                      ? event.clientX - press.x
                                      : event.clientY - press.y,
                          },
                      }
                    : { offset: { x: event.clientX - press.x, y: event.clientY - press.y } }),
            });
        };

        const release = (): void => {
            const press = current.current;

            end();

            if (!press) return;

            if (!press.isDrag) {
                press.onClick?.();
            } else if (press.target && JSON.stringify(press.target) !== JSON.stringify(press.origin)) {
                latest.current.onPlace(press.index, press.target);
            }
        };

        const escape = (event: KeyboardEvent): void => {
            if (event.key !== 'Escape' || !current.current?.isDrag) return;

            event.preventDefault();
            event.stopPropagation();
            end();
        };

        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', release);
        window.addEventListener('pointercancel', end);
        window.addEventListener('keydown', escape, true);

        return (): void => {
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', release);
            window.removeEventListener('pointercancel', end);
            window.removeEventListener('keydown', escape, true);
        };
    }, [isPressed]);

    return {
        preview,
        cancel: end,
        press: (event, press) => {
            if (event.button !== 0) return;

            current.current = { ...press, x: event.clientX, y: event.clientY, isDrag: false };
            setIsPressed(true);
        },
    };
}
