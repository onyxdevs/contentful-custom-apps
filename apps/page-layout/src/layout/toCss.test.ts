import { cardsOverPicture, hero, threeFeatures } from '../samples';
import { toCss } from './toCss';

const lines = (...rules: string[]): string => rules.join('\n');

describe('toCss', () => {
    it('writes the hero as one column, then two shares from the tablet up', () => {
        expect(toCss('#hero', hero)).toBe(
            lines(
                '#hero { display: grid; grid-template-columns: minmax(0, 1fr); }',
                '@media (min-width: 768px) { #hero { grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); } #hero > :nth-child(1) { grid-column: 1 / 2; grid-row: 1 / 2; } #hero > :nth-child(2) { grid-column: 2 / 3; grid-row: 1 / 2; } }',
            ),
        );
    });

    it('leaves three features to CSS grid to place', () => {
        expect(toCss('.f', threeFeatures)).toBe(
            lines(
                '.f { display: grid; grid-template-columns: minmax(0, 1fr); }',
                '@media (min-width: 768px) { .f { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr); } }',
            ),
        );
    });

    it('lays the cards over the picture by putting them on its rows', () => {
        expect(toCss('#c', cardsOverPicture)).toBe(
            lines(
                '#c { display: grid; grid-template-columns: minmax(0, 1fr); }',
                '@media (min-width: 768px) { #c { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr); grid-template-rows: minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr); } ' +
                    '#c > :nth-child(1) { grid-column: 1 / 4; grid-row: 1 / 3; } #c > :nth-child(2) { grid-column: 1 / 2; grid-row: 2 / 4; } ' +
                    '#c > :nth-child(3) { grid-column: 2 / 3; grid-row: 2 / 4; } #c > :nth-child(4) { grid-column: 3 / 4; grid-row: 2 / 4; } }',
            ),
        );
    });

    it('orders media queries smallest first and is a grid even when nothing is said for phones', () => {
        expect(toCss('#a', { grid: { xl: { columns: [1, 1] }, sm: { rows: [1] } }, items: [{ entry: 'x' }] })).toBe(
            lines(
                '#a { display: grid; }',
                '@media (min-width: 576px) { #a { grid-template-rows: minmax(0, 1fr); } }',
                '@media (min-width: 1200px) { #a { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } }',
            ),
        );
    });

    it('writes nothing for an empty field', () => {
        expect(toCss('#a', undefined)).toBe('');
    });

    it('writes each gap where it is set, and lets a larger screen inherit it', () => {
        expect(
            toCss('#p', {
                grid: {
                    xs: { columns: [1], rowGap: '1rem' },
                    md: { columns: [1, 1], columnGap: '24px' },
                    xl: { rowGap: '0' },
                },
            }),
        ).toBe(
            lines(
                '#p { display: grid; grid-template-columns: minmax(0, 1fr); row-gap: 1rem; }',
                '@media (min-width: 768px) { #p { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); column-gap: 24px; } }',
                '@media (min-width: 1200px) { #p { row-gap: 0; } }',
            ),
        );
    });

    it('writes a share so that content cannot widen it, and any other size as it is', () => {
        expect(
            toCss('#p', { grid: { xs: { columns: ['300px', 2, 'auto', 'minmax(200px, 1fr)'], rows: ['auto', 1] } } }),
        ).toBe(
            '#p { display: grid; grid-template-columns: 300px minmax(0, 2fr) auto minmax(200px, 1fr); grid-template-rows: auto minmax(0, 1fr); }',
        );
    });

    it('writes where items stand, for the grid and for an item that says otherwise', () => {
        expect(
            toCss('#p', {
                grid: { xs: { columns: [1, 1], alignItems: 'center' }, md: { justifyItems: 'start' } },
                items: [
                    { entry: 'a', self: { xs: { justify: 'end' } } },
                    { entry: 'b', at: { md: { column: [1, 3], row: [1, 2] } }, self: { md: { align: 'stretch' } } },
                ],
            }),
        ).toBe(
            lines(
                '#p { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: center; }',
                '#p > :nth-child(1) { justify-self: end; }',
                '@media (min-width: 768px) { #p { justify-items: start; } #p > :nth-child(2) { grid-column: 1 / 3; grid-row: 1 / 2; align-self: stretch; } }',
            ),
        );
    });

    it('writes a layer as z-index, and keeps the layers among the items of the page', () => {
        expect(
            toCss('#p', {
                items: [
                    { entry: 'a', self: { md: { layer: 2 } } },
                    { entry: 'b', self: { xs: { layer: -1 }, xl: { layer: 0 } } },
                ],
            }),
        ).toBe(
            lines(
                '#p { display: grid; isolation: isolate; }',
                // Without it the second item, back on 0 on the desktop, would lie over the first, which says nothing there
                '#p > * { z-index: 0; }',
                '#p > :nth-child(2) { z-index: -1; }',
                '@media (min-width: 768px) { #p > :nth-child(1) { z-index: 2; } }',
                '@media (min-width: 1200px) { #p > :nth-child(2) { z-index: 0; } }',
            ),
        );
    });

    it('writes how items without a place fill the grid', () => {
        expect(toCss('#p', { grid: { xs: { flow: 'row dense' }, md: { flow: 'column' } } })).toBe(
            lines(
                '#p { display: grid; grid-auto-flow: row dense; }',
                '@media (min-width: 768px) { #p { grid-auto-flow: column; } }',
            ),
        );
    });

    it('writes how much an item covers where the grid places it, and not where it has a place', () => {
        expect(
            toCss('#p', {
                items: [
                    { entry: 'a', self: { xs: { spanColumns: 2 }, xl: { spanRows: 2 } } },
                    {
                        entry: 'b',
                        at: { md: { column: [1, 2], row: [1, 3] } },
                        self: { xs: { spanRows: 2 }, xl: { spanColumns: 3 } },
                    },
                ],
            }),
        ).toBe(
            lines(
                '#p { display: grid; }',
                '#p > :nth-child(1) { grid-column: span 2; }',
                '#p > :nth-child(2) { grid-row: span 2; }',
                '@media (min-width: 768px) { #p > :nth-child(2) { grid-column: 1 / 2; grid-row: 1 / 3; } }',
                '@media (min-width: 1200px) { #p > :nth-child(1) { grid-row: span 2; } }',
            ),
        );
    });

    it('writes as many columns as fit, and lets the grid place every item while they hold', () => {
        expect(
            toCss('#p', {
                grid: {
                    xs: { columns: [1, 1] },
                    md: { columns: { repeat: 'auto-fit', min: '240px' } },
                    xl: { columns: [1, 1, 1] },
                },
                items: [
                    { entry: 'a', at: { xs: { column: [1, 3], row: [1, 2] } }, self: { md: { spanColumns: 2 } } },
                    { entry: 'b' },
                ],
            }),
        ).toBe(
            lines(
                '#p { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }',
                '#p > :nth-child(1) { grid-column: 1 / 3; grid-row: 1 / 2; }',
                '@media (min-width: 768px) { #p { grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); } #p > :nth-child(1) { grid-column: span 2; grid-row: auto; } }',
                // A list again: the place the phone gave holds again
                '@media (min-width: 1200px) { #p { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr); } #p > :nth-child(1) { grid-column: 1 / 3; grid-row: 1 / 2; } }',
            ),
        );
    });

    it('writes no layer rule at all for a page without one', () => {
        expect(toCss('#p', { items: [{ entry: 'a', self: { xs: { justify: 'end' } } }] })).toBe(
            lines('#p { display: grid; }', '#p > :nth-child(1) { justify-self: end; }'),
        );
    });

    it('holds a place back while the columns repeat, and writes it where they are a list', () => {
        expect(
            toCss('#p', {
                grid: { xs: { columns: { repeat: 'auto-fill', min: '10rem' } }, xl: { columns: [1, 1] } },
                items: [{ entry: 'a', at: { md: { column: [1, 2], row: [1, 2] } } }],
            }),
        ).toBe(
            lines(
                '#p { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(10rem, 100%), 1fr)); }',
                '@media (min-width: 1200px) { #p { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } #p > :nth-child(1) { grid-column: 1 / 2; grid-row: 1 / 2; } }',
            ),
        );
    });

    it('takes a span back where a larger screen says one cell again', () => {
        expect(toCss('#p', { items: [{ entry: 'a', self: { xs: { spanColumns: 2 }, md: { spanColumns: 1 } } }] })).toBe(
            lines(
                '#p { display: grid; }',
                '#p > :nth-child(1) { grid-column: span 2; }',
                '@media (min-width: 768px) { #p > :nth-child(1) { grid-column: auto; } }',
            ),
        );
    });
});
