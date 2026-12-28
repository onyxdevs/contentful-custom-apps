import { useLayoutEffect, useRef } from 'react';

import type { IDrag } from './useDrag.types';

/** How long a dropped item takes to reach its place, in milliseconds. */
const SETTLE_MS = 180;

/**
 * A moved item follows the pointer and a pulled edge does too, so on release the item is somewhere
 * between two places, or between two sizes. It glides from there to where it now belongs (its new
 * place, or the old one when the drag came to nothing) and does not jump. Nothing moves for someone
 * who asked the system for less motion.
 */
export function useDropAnimation(grid: HTMLElement | null, preview: IDrag['preview']): void {
    const held = useRef<{ index: number; box: DOMRect } | undefined>(undefined);

    useLayoutEffect(() => {
        const itemAt = (index: number): HTMLElement | null | undefined =>
            grid?.querySelector<HTMLElement>(`[data-item="${index}"]`);

        if (preview?.offset || preview?.pull) {
            const element = itemAt(preview.index);

            held.current = element ? { index: preview.index, box: element.getBoundingClientRect() } : undefined;

            return;
        }

        const from = held.current;
        const element = from && itemAt(from.index);

        held.current = undefined;

        // jsdom and old browsers have no Web Animations: the item is simply in its place
        if (!from || !element || typeof element.animate !== 'function') return;

        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

        const box = element.getBoundingClientRect();
        const timing = { duration: SETTLE_MS, easing: 'cubic-bezier(0.2, 0, 0, 1)' };
        const sides = {
            marginLeft: from.box.left - box.left,
            marginTop: from.box.top - box.top,
            marginRight: box.right - from.box.right,
            marginBottom: box.bottom - from.box.bottom,
        };

        if (Object.values(sides).every((side) => Math.abs(side) < 0.5)) return;

        if (Math.abs(from.box.width - box.width) < 0.5 && Math.abs(from.box.height - box.height) < 0.5) {
            // Moved: the same size, somewhere else
            element.animate(
                [
                    {
                        transform: `translate(${sides.marginLeft}px, ${sides.marginTop}px)`,
                        boxShadow: '0 8px 24px rgb(25 37 50 / 20%)',
                        zIndex: 3,
                    },
                    { transform: 'none', boxShadow: '0 0 0 rgb(25 37 50 / 0%)', zIndex: 3 },
                ],
                timing,
            );

            return;
        }

        // Resized: margins give it the box it had, and let go of it
        element.animate(
            [
                Object.fromEntries(Object.entries(sides).map(([side, by]) => [side, `${by}px`])),
                { marginLeft: '0px', marginTop: '0px', marginRight: '0px', marginBottom: '0px' },
            ],
            timing,
        );
    });
}
