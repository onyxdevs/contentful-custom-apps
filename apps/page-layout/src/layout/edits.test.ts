import type { ILayoutValue } from '@custom-apps/types';

import { cardsOverPicture } from '../samples';
import { layerText } from './describe';
import {
    addEntry,
    addGroup,
    addTrack,
    alignItem,
    alignItems,
    movePlace,
    orderItem,
    raise,
    removeItem,
    removeTrack,
    resizePlace,
    setColumnsMode,
    setFlow,
    setGridSetting,
    setLayer,
    setSpan,
    setPlace,
    setTrack,
} from './edits';
import { isLayout } from './isLayout';
import { fallbackSource, resolvePlace, resolveTracks } from './resolve';

const place = { column: [2, 3] as [number, number], row: [1, 2] as [number, number] };
const bounds = { columns: 3, rows: 2 };

describe('places', () => {
    it('are stored for one screen size and dropped again, keeping the value sparse', () => {
        const placed = setPlace({ items: [{ entry: 'a' }] }, 0, 'md', place);

        expect(placed).toStrictEqual({ items: [{ entry: 'a', at: { md: place } }] });
        expect(setPlace(placed, 0, 'md', undefined)).toStrictEqual({ items: [{ entry: 'a' }] });
    });

    it('are inherited by larger screens until one has its own', () => {
        const at = { md: place };

        expect(resolvePlace(at, 'xs')).toBeUndefined();
        expect(resolvePlace(at, 'xl')).toStrictEqual(place);
        expect(fallbackSource(at, 'xl')).toBeUndefined();
        expect(fallbackSource({ ...at, xl: place }, 'xl')).toBe('md');
        expect(fallbackSource(at, 'md')).toBeUndefined();
    });

    it('move by whole lines, keeping their span, as far as one new row', () => {
        expect(movePlace(place, 5, 0, bounds)).toStrictEqual({ column: [3, 4], row: [1, 2] });
        expect(movePlace(place, -5, 5, bounds)).toStrictEqual({ column: [1, 2], row: [3, 4] });
    });

    it('are resized by one edge and always cover a track', () => {
        expect(resizePlace(place, 'left', 9, bounds)).toStrictEqual({ column: [2, 3], row: [1, 2] });
        expect(resizePlace(place, 'left', 1, bounds)).toStrictEqual({ column: [1, 3], row: [1, 2] });
        expect(resizePlace(place, 'right', 9, bounds)).toStrictEqual({ column: [2, 4], row: [1, 2] });
        expect(resizePlace(place, 'bottom', 9, bounds)).toStrictEqual({ column: [2, 3], row: [1, 4] });
    });
});

describe('items', () => {
    const value: ILayoutValue = { items: [{ entry: 'a' }, { items: [{ entry: 'b' }, { entry: 'c' }] }] };

    it('adds an entry, a group, and an entry into a group', () => {
        expect(addEntry(undefined, 'a')).toStrictEqual({ items: [{ entry: 'a' }] });
        expect(addGroup(undefined)).toStrictEqual({ items: [{ items: [] }] });
        expect(addEntry(value, 'a', 1)).toStrictEqual({
            items: [{ entry: 'a' }, { items: [{ entry: 'b' }, { entry: 'c' }, { entry: 'a' }] }],
        });
    });

    it('changes the order on the page and inside a group', () => {
        expect(orderItem(value, { index: 0 }, 1)?.items).toStrictEqual([value.items![1], value.items![0]]);
        expect(orderItem(value, { index: 1, child: 1 }, -1)?.items?.[1]).toStrictEqual({
            items: [{ entry: 'c' }, { entry: 'b' }],
        });
        expect(orderItem(value, { index: 0 }, -1)).toStrictEqual(value);
    });

    it('removes by position, so the same entry twice stays apart', () => {
        const twice = { items: [{ entry: 'a', at: { md: place } }, { entry: 'a' }] };

        expect(removeItem(twice, { index: 1 })).toStrictEqual({ items: [twice.items[0]] });
        expect(removeItem(value, { index: 1, child: 0 })?.items?.[1]).toStrictEqual({ items: [{ entry: 'c' }] });
    });

    it('empties the field with the last item, but keeps a chosen grid', () => {
        expect(removeItem({ items: [{ entry: 'a' }] }, { index: 0 })).toBeUndefined();
        expect(removeItem({ grid: { md: { columns: [2, 1] } }, items: [{ entry: 'a' }] }, { index: 0 })).toStrictEqual({
            grid: { md: { columns: [2, 1] } },
        });
    });
});

describe('columns and rows', () => {
    it('adds and shares tracks at one screen size', () => {
        expect(addTrack(undefined, 'xl', 'columns', [1])).toStrictEqual({ grid: { xl: { columns: [1, 1] } } });
        expect(setTrack({ grid: { md: { columns: [1, 1] } } }, 'md', 'columns', [1, 1], 0, 3)).toStrictEqual({
            grid: { md: { columns: [3, 1] } },
        });
    });

    it('inherits columns and rows separately', () => {
        expect(resolveTracks({ xs: { columns: [1] }, md: { rows: [2] } }, 'xl')).toStrictEqual({
            columns: [1],
            rows: [2],
        });
    });

    it('pulls items in when the last column goes, at that size only', () => {
        const next = removeTrack(cardsOverPicture, 'xl', 'columns', [1, 1, 1]);

        expect(next?.grid?.xl).toStrictEqual({ columns: [1, 1] });
        expect(next?.items?.map((item) => item.at?.xl)).toStrictEqual([
            { column: [1, 3], row: [1, 3] },
            undefined,
            undefined,
            { column: [2, 3], row: [2, 4] },
        ]);
        expect(next?.items?.map((item) => item.at?.md)).toStrictEqual(
            cardsOverPicture.items!.map((item) => item.at!.md),
        );
    });

    it('lets rows be sized by their content again when the only listed one goes', () => {
        expect(removeTrack({ grid: { md: { rows: [2] } } }, 'md', 'rows', [2])).toBeUndefined();
    });
});

describe('gaps', () => {
    it('are stored for one screen size and dropped again, keeping the value sparse', () => {
        const withGap = setGridSetting({ grid: { md: { columns: [1, 1] } } }, 'md', 'columnGap', '24px');

        expect(withGap).toStrictEqual({ grid: { md: { columns: [1, 1], columnGap: '24px' } } });
        expect(setGridSetting(withGap, 'xl', 'rowGap', '1rem')).toStrictEqual({
            grid: { md: { columns: [1, 1], columnGap: '24px' }, xl: { rowGap: '1rem' } },
        });
        expect(setGridSetting(withGap, 'md', 'columnGap', undefined)).toStrictEqual({
            grid: { md: { columns: [1, 1] } },
        });
        expect(
            setGridSetting(setGridSetting(undefined, 'xs', 'rowGap', '8px'), 'xs', 'rowGap', undefined),
        ).toBeUndefined();
    });

    it('inherit each by itself, and a 0 takes one back', () => {
        expect(resolveTracks({ xs: { rowGap: '8px', columnGap: '8px' }, md: { columnGap: '0' } }, 'xl')).toStrictEqual({
            rowGap: '8px',
            columnGap: '0',
        });
    });
});

describe('where items stand', () => {
    const two: ILayoutValue = { grid: { md: { columns: [1, 1] } }, items: [{ entry: 'a' }, { entry: 'b' }] };

    it('is stored for the grid at one screen size, and taken back by choosing what it would inherit', () => {
        const centred = alignItems(two, 'md', 'align', 'center');

        expect(centred).toStrictEqual({
            grid: { md: { columns: [1, 1], alignItems: 'center' } },
            items: [{ entry: 'a' }, { entry: 'b' }],
        });
        // The desktop already inherits «center»: choosing it there stores nothing
        expect(alignItems(centred, 'xl', 'align', 'center')).toStrictEqual(centred);
        expect(alignItems(centred, 'xl', 'align', 'stretch')?.grid).toStrictEqual({
            md: { columns: [1, 1], alignItems: 'center' },
            xl: { alignItems: 'stretch' },
        });
        expect(alignItems(centred, 'md', 'align', 'stretch')).toStrictEqual(two);
        expect(alignItems(undefined, 'xs', 'justify', 'stretch')).toBeUndefined();
    });

    it('is stored for one item only where it is not what the item would do anyway', () => {
        const ended = alignItem(two, 1, 'md', 'justify', 'end');

        expect(ended?.items).toStrictEqual([{ entry: 'a' }, { entry: 'b', self: { md: { justify: 'end' } } }]);
        expect(alignItem(ended, 1, 'xl', 'justify', 'end')).toStrictEqual(ended);
        expect(alignItem(ended, 1, 'xl', 'align', 'start')?.items?.[1]).toStrictEqual({
            entry: 'b',
            self: { md: { justify: 'end' }, xl: { align: 'start' } },
        });
        expect(alignItem(ended, 1, 'md', 'justify', 'stretch')).toStrictEqual(two);

        // The grid says «center»: an item that chooses it follows the grid, and one that fills says so
        const centred = alignItems(two, 'md', 'align', 'center');

        expect(alignItem(centred, 0, 'md', 'align', 'center')).toStrictEqual(centred);
        expect(alignItem(centred, 0, 'md', 'align', 'stretch')?.items?.[0]).toStrictEqual({
            entry: 'a',
            self: { md: { align: 'stretch' } },
        });
    });
});

describe('layers', () => {
    const pile: ILayoutValue = { items: [{ entry: 'a' }, { entry: 'b' }, { entry: 'c' }] };

    it('are stored for one screen size, and dropped when they are what the item would lie on anyway', () => {
        const lifted = setLayer(pile, 0, 'md', 2);

        expect(lifted?.items?.[0]).toStrictEqual({ entry: 'a', self: { md: { layer: 2 } } });
        expect(setLayer(lifted, 0, 'xl', 2)).toStrictEqual(lifted);
        expect(setLayer(lifted, 0, 'xl', 0)?.items?.[0]).toStrictEqual({
            entry: 'a',
            self: { md: { layer: 2 }, xl: { layer: 0 } },
        });
        expect(setLayer(lifted, 0, 'md', 0)).toStrictEqual(pile);
    });

    it('bring an item over all others or under them, and leave one that is there already', () => {
        // The last of one layer is on top already, and the first is at the back
        expect(raise(pile, 2, 'xs', 'front')).toBe(pile);
        expect(raise(pile, 0, 'xs', 'back')).toBe(pile);

        const front = raise(pile, 0, 'xs', 'front');

        expect(front?.items).toStrictEqual([
            { entry: 'a', self: { xs: { layer: 1 } } },
            { entry: 'b' },
            { entry: 'c' },
        ]);
        // Later in the list than the one in front: its layer is enough
        expect(raise(front, 1, 'xs', 'front')?.items?.[1]).toStrictEqual({ entry: 'b', self: { xs: { layer: 1 } } });
        expect(raise(front, 2, 'xs', 'back')?.items?.[2]).toStrictEqual({ entry: 'c', self: { xs: { layer: -1 } } });
        // On the desktop only: the phone keeps its pile
        expect(raise(pile, 2, 'xl', 'back')?.items?.[2]).toStrictEqual({ entry: 'c', self: { xl: { layer: -1 } } });

        const alone: ILayoutValue = { items: [{ entry: 'a' }] };

        expect(raise(alone, 0, 'xs', 'front')).toBe(alone);
    });

    it('go to the back by position alone when the list already has the item first of the lowest', () => {
        // «a» and «b» share the lowest layer, and «a» comes first: its layer is enough to be under «b»
        const lifted: ILayoutValue = {
            items: [{ entry: 'a', self: { xs: { layer: 2 } } }, { entry: 'b' }, { entry: 'c' }],
        };

        expect(raise(lifted, 0, 'xs', 'back')).toStrictEqual(pile);
        expect(raise(pile, 1, 'xs', 'back')?.items?.[1]).toStrictEqual({ entry: 'b', self: { xs: { layer: -1 } } });
    });

    it('stay where they are when no layer within the limits would do it', () => {
        const top: ILayoutValue = { items: [{ entry: 'a' }, { entry: 'b', self: { xs: { layer: 99 } } }] };
        const bottom: ILayoutValue = { items: [{ entry: 'a', self: { xs: { layer: -99 } } }, { entry: 'b' }] };

        expect(raise(top, 0, 'xs', 'front')).toBe(top);
        expect(raise(bottom, 1, 'xs', 'back')).toBe(bottom);
        // Later in the list, the limit itself is enough
        expect(raise({ items: [...top.items!].reverse() }, 1, 'xs', 'front')?.items?.[1]).toStrictEqual({
            entry: 'a',
            self: { xs: { layer: 99 } },
        });
    });

    it('keep the layer a larger screen has of its own', () => {
        expect(setLayer({ items: [{ entry: 'a', self: { xl: { layer: 5 } } }] }, 0, 'md', 2)).toStrictEqual({
            items: [{ entry: 'a', self: { md: { layer: 2 }, xl: { layer: 5 } } }],
        });
    });

    it('say what an item lies on by its layer first and its position second', () => {
        const place = { column: [1, 2], row: [1, 2] } as const;
        const places = [place, place, { column: [2, 3], row: [1, 2] }] as never;
        const name = (index: number): string => 'abc'[index]!;

        expect(layerText(places, [0, 0, 0], 1, name)).toBe('above a');
        expect(layerText(places, [0, 0, 0], 0, name)).toBe('under b');
        expect(layerText(places, [1, 0, 0], 0, name)).toBe('above b');
        expect(layerText(places, [1, 0, 0], 1, name)).toBe('under a');
        expect(layerText(places, [0, 0, 5], 2, name)).toBe('nothing overlaps');

        // Three on one cell: the nearest one under it, by layer before position
        const three = [place, place, place] as never;

        expect(layerText(three, [0, 0, 0], 2, name)).toBe('above b');
        expect(layerText(three, [0, 2, 1], 2, name)).toBe('above a');
        expect(layerText(three, [0, 2, 1], 1, name)).toBe('above c');
        expect(layerText(three, [0, 2, 1], 0, name)).toBe('under c');
    });
});

describe('flow', () => {
    it('is stored for one screen size, and dropped when it is what the screen would do anyway', () => {
        const dense = setFlow({ grid: { md: { columns: [1, 1] } } }, 'md', 'row dense');

        expect(dense).toStrictEqual({ grid: { md: { columns: [1, 1], flow: 'row dense' } } });
        expect(setFlow(dense, 'xl', 'row dense')).toStrictEqual(dense);
        expect(setFlow(dense, 'xl', 'column')).toStrictEqual({
            grid: { md: { columns: [1, 1], flow: 'row dense' }, xl: { flow: 'column' } },
        });
        expect(setFlow(dense, 'md', 'row')).toStrictEqual({ grid: { md: { columns: [1, 1] } } });
        expect(setFlow(undefined, 'xs', 'row')).toBeUndefined();
    });
});

describe('spans', () => {
    it('are stored for one screen size, and dropped when the item covers that much anyway', () => {
        const two: ILayoutValue = { items: [{ entry: 'a' }, { entry: 'b' }] };
        const wide = setSpan(two, 0, 'md', 'columns', 2);

        expect(wide?.items?.[0]).toStrictEqual({ entry: 'a', self: { md: { spanColumns: 2 } } });
        expect(setSpan(wide, 0, 'xl', 'columns', 2)).toStrictEqual(wide);
        expect(setSpan(wide, 0, 'xl', 'rows', 3)?.items?.[0]).toStrictEqual({
            entry: 'a',
            self: { md: { spanColumns: 2 }, xl: { spanRows: 3 } },
        });
        expect(setSpan(wide, 0, 'xl', 'columns', 1)?.items?.[0]).toStrictEqual({
            entry: 'a',
            self: { md: { spanColumns: 2 }, xl: { spanColumns: 1 } },
        });
        expect(setSpan(wide, 0, 'md', 'columns', 1)).toStrictEqual(two);
    });
});

describe('columns as many as fit', () => {
    const listed: ILayoutValue = { grid: { xs: { columns: [1] }, md: { columns: [3, 2] } } };
    const repeated: ILayoutValue = { grid: { xs: { columns: { repeat: 'auto-fill', min: '300px' } } } };

    it('start from 240px on a screen that inherits a list, and only drop its word where they are inherited', () => {
        expect(setColumnsMode(listed, 'xl', 'repeat', 2)).toStrictEqual({
            grid: { ...listed.grid, xl: { columns: { repeat: 'auto-fit', min: '240px' } } },
        });
        expect(
            setColumnsMode({ grid: { ...repeated.grid, md: { columns: [1, 1] } } }, 'md', 'repeat', 2),
        ).toStrictEqual(repeated);
    });

    it('become the list a smaller screen has, or as many equal shares as there are columns', () => {
        expect(setColumnsMode(setColumnsMode(listed, 'xl', 'repeat', 2), 'xl', 'list', 5)).toStrictEqual(listed);
        expect(setColumnsMode(repeated, 'md', 'list', 3)).toStrictEqual({
            grid: { ...repeated.grid, md: { columns: [1, 1, 1] } },
        });
        expect(setColumnsMode(repeated, 'xs', 'list', 0)).toStrictEqual({ grid: { xs: { columns: [1] } } });
    });

    it('move no item when a row goes, since no place holds there', () => {
        const value: ILayoutValue = {
            grid: {
                xs: { columns: [1, 1] },
                md: { columns: { repeat: 'auto-fit', min: '240px' }, rows: [1, 1] },
                xl: { columns: [1, 1] },
            },
            items: [{ entry: 'a', at: { xs: { column: [1, 2], row: [2, 3] } } }],
        };

        expect(removeTrack(value, 'md', 'rows', [1, 1])).toStrictEqual({
            grid: { ...value.grid, md: { columns: { repeat: 'auto-fit', min: '240px' }, rows: [1] } },
            items: value.items,
        });
    });
});

describe('isLayout', () => {
    it('knows a layout', () => {
        expect(isLayout({})).toBe(true);
        expect(isLayout({ grid: { xs: { columnGap: '1.5rem', rowGap: '0' } } })).toBe(true);
        expect(
            isLayout({ grid: { xs: { columns: [1] }, md: { columns: { repeat: 'auto-fill', min: '16rem' } } } }),
        ).toBe(true);
        expect(
            isLayout({
                grid: { xs: { justifyItems: 'center', alignItems: 'end', flow: 'column dense' } },
                items: [
                    { entry: 'a', self: { md: { justify: 'start', layer: -99, spanColumns: 2, spanRows: 1 } } },
                    { items: [], self: { xs: { align: 'stretch' } } },
                ],
            }),
        ).toBe(true);
        expect(isLayout({ grid: { xs: { columns: ['300px', 1, 'minmax(200px, 1fr)'], rows: ['auto'] } } })).toBe(true);
        expect(isLayout(cardsOverPicture)).toBe(true);
        expect(isLayout({ items: [{ items: [] }] })).toBe(true);
    });

    it.each([
        ['a string', 'hello'],
        ['a list', []],
        ['a table value', { rows: [['a']], headerRow: true, headerColumn: false }],
        ['an unknown breakpoint', { grid: { huge: { columns: [1] } } }],
        ['a place that covers nothing', { items: [{ entry: 'a', at: { xs: { column: [2, 2], row: [1, 2] } } }] }],
        ['a place with no rows', { items: [{ entry: 'a', at: { xs: { column: [1, 2] } } }] }],
        ['a group in a group', { items: [{ items: [{ items: [] }] }] }],
        ['a size CSS grid has no track for', { grid: { xs: { columns: ['1fr'] } } }],
        ['a size that is more than one', { grid: { xs: { columns: ['auto auto'] } } }],
        ['a way to stand that CSS grid has not', { grid: { xs: { alignItems: 'middle' } } }],
        ['a flow that CSS grid has not', { grid: { xs: { flow: 'dense row' } } }],
        ['columns repeated some other way', { grid: { xs: { columns: { repeat: 'auto', min: '240px' } } } }],
        ['repeated columns of no least width', { grid: { xs: { columns: { repeat: 'auto-fit' } } } }],
        ['repeated columns as wide as a word', { grid: { xs: { columns: { repeat: 'auto-fit', min: 'wide' } } } }],
        ['repeated rows', { grid: { xs: { rows: { repeat: 'auto-fit', min: '240px' } } } }],
        ['repeated columns with no word on how', { grid: { xs: { columns: { min: '240px' } } } }],
        ['repeated columns of no width', { grid: { xs: { columns: { repeat: 'auto-fit', min: '0' } } } }],
        ['repeated columns of no width in pixels', { grid: { xs: { columns: { repeat: 'auto-fit', min: '0px' } } } }],
        ['items that stand across some other way', { grid: { xs: { justifyItems: 'middle' } } }],
        ['an item that stands down some other way', { items: [{ entry: 'a', self: { xs: { align: 'top' } } }] }],
        ['a layer under the lowest', { items: [{ entry: 'a', self: { xs: { layer: -100 } } }] }],
        [
            'an item that covers more than a grid is wide',
            { items: [{ entry: 'a', self: { xs: { spanColumns: 25 } } }] },
        ],
        ['a group with a layer that is no whole number', { items: [{ items: [], self: { xs: { layer: 1.5 } } }] }],
        ['an item that stands some other way', { items: [{ entry: 'a', self: { xs: { justify: 'left' } } }] }],
        ['a layer that is not a whole number', { items: [{ entry: 'a', self: { xs: { layer: 1.5 } } }] }],
        ['a layer out of reach', { items: [{ entry: 'a', self: { xs: { layer: 100 } } }] }],
        ['an item that covers no column', { items: [{ entry: 'a', self: { xs: { spanColumns: 0 } } }] }],
        ['an item that covers half a row', { items: [{ entry: 'a', self: { xs: { spanRows: 1.5 } } }] }],
        ['an entry in a group that stands its own way', { items: [{ items: [{ entry: 'a', self: {} }] }] }],
        ['a gap with no unit', { grid: { xs: { columnGap: '16' } } }],
        ['a gap that is a number', { grid: { xs: { rowGap: 16 } } }],
        ['a gap that is more than a length', { grid: { xs: { rowGap: '16px; color: red' } } }],
        ['an item with more than the app knows', { items: [{ entry: 'a', title: 'A' }] }],
    ])('refuses %s', (_, value) => {
        expect(isLayout(value)).toBe(false);
    });
});
