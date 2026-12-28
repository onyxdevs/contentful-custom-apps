/** The three example pages offered in the playground. */
import type { ILayoutValue } from '@custom-apps/types';

export const hero: ILayoutValue = {
    grid: { xs: { columns: [1] }, md: { columns: [3, 2] } },
    items: [
        { entry: 'text-hero', at: { md: { column: [1, 2], row: [1, 2] } } },
        { entry: 'image-hero', at: { md: { column: [2, 3], row: [1, 2] } } },
    ],
};

export const threeFeatures: ILayoutValue = {
    grid: { xs: { columns: [1] }, md: { columns: [1, 1, 1] } },
    items: [1, 2, 3].map((n) => ({ items: [{ entry: `image-${n}` }, { entry: `text-${n}` }] })),
};

export const cardsOverPicture: ILayoutValue = {
    grid: { xs: { columns: [1] }, md: { columns: [1, 1, 1], rows: [2, 1, 1] } },
    items: [
        { entry: 'image-back', at: { md: { column: [1, 4], row: [1, 3] } } },
        ...[1, 2, 3].map((n) => ({
            items: [{ entry: `image-${n}` }, { entry: `text-${n}` }],
            at: { md: { column: [n, n + 1] as [number, number], row: [2, 4] as [number, number] } },
        })),
    ],
};
