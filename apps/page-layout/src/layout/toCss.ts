/**
 * Turns a stored layout into plain CSS grid, for any front end. Render one element per
 * item, in the order of the list, as the children of the element `selector` matches.
 */
import {
    BREAKPOINTS,
    BREAKPOINT_MIN_WIDTHS,
    type IGridPlace,
    type IGridSelf,
    type IGridTracks,
    type ILayoutValue,
    type TGridTrack,
    type TLayoutItem,
} from '@custom-apps/types';

import { placeIn, resolveSelf, resolveTracks } from './resolve';
import { isRepeating } from './track';

/** A share is `minmax(0, …fr)`, so that long content never widens its column past it. Any other size is CSS already. */
export const toTracks = (tracks: readonly TGridTrack[]): string =>
    tracks.map((track) => (typeof track === 'number' ? `minmax(0, ${track}fr)` : track)).join(' ');

/** As many columns as fit. `min(…, 100%)` lets one column be narrower than its least on a screen that is narrower still. */
export const toColumns = (columns: NonNullable<IGridTracks['columns']>): string =>
    isRepeating(columns) ? `repeat(${columns.repeat}, minmax(min(${columns.min}, 100%), 1fr))` : toTracks(columns);

const covering = (count: number | undefined): string => (count && count > 1 ? `span ${count}` : 'auto');

/** `grid-column` and `grid-row` of an item: the lines of its place, or else how much it covers where the grid puts it. */
export const toArea = (place: IGridPlace | undefined, self: IGridSelf): { column: string; row: string } => ({
    column: place ? place.column.join(' / ') : covering(self.spanColumns),
    row: place ? place.row.join(' / ') : covering(self.spanRows),
});

/** Whether any item has a layer of its own at any screen size. */
export const isLayered = (items: readonly TLayoutItem[] | undefined): boolean =>
    !!items?.some((item) => Object.values(item.self ?? {}).some((self) => self.layer !== undefined));

export function toCss(selector: string, value: ILayoutValue | undefined): string {
    if (!value) return '';

    const hasLayers = isLayered(value.items);
    // What the rules written so far make of each item, so that a screen size writes only what changes there
    const held = (value.items ?? []).map(() => ({ column: 'auto', row: 'auto' }));

    return BREAKPOINTS.flatMap((breakpoint) => {
        const tracks = value.grid?.[breakpoint];
        const container = [
            breakpoint === 'xs' ? 'display: grid;' : '',
            // Layers are among the page's items only: none of them goes under the page or over what is beside it
            breakpoint === 'xs' && hasLayers ? 'isolation: isolate;' : '',
            tracks?.columns ? `grid-template-columns: ${toColumns(tracks.columns)};` : '',
            tracks?.rows ? `grid-template-rows: ${toTracks(tracks.rows)};` : '',
            tracks?.columnGap ? `column-gap: ${tracks.columnGap};` : '',
            tracks?.rowGap ? `row-gap: ${tracks.rowGap};` : '',
            tracks?.justifyItems ? `justify-items: ${tracks.justifyItems};` : '',
            tracks?.alignItems ? `align-items: ${tracks.alignItems};` : '',
            tracks?.flow ? `grid-auto-flow: ${tracks.flow};` : '',
        ].filter(Boolean);
        const rules = container.length > 0 ? [`${selector} { ${container.join(' ')} }`] : [];

        // Every item lies on layer 0 unless it says otherwise: without this one that says 0 would lie over all that say nothing
        if (breakpoint === 'xs' && hasLayers) rules.push(`${selector} > * { z-index: 0; }`);

        const grid = resolveTracks(value.grid, breakpoint);

        value.items?.forEach((item, index) => {
            const self = item.self?.[breakpoint];
            const now = toArea(placeIn(grid, item, breakpoint), resolveSelf(item.self, breakpoint));
            const own = [
                now.column === held[index]!.column ? '' : `grid-column: ${now.column};`,
                now.row === held[index]!.row ? '' : `grid-row: ${now.row};`,
                self?.justify ? `justify-self: ${self.justify};` : '',
                self?.align ? `align-self: ${self.align};` : '',
                self?.layer === undefined ? '' : `z-index: ${self.layer};`,
            ].filter(Boolean);

            held[index] = now;

            if (own.length > 0) rules.push(`${selector} > :nth-child(${index + 1}) { ${own.join(' ')} }`);
        });

        if (rules.length === 0) return [];

        return breakpoint === 'xs'
            ? rules
            : [`@media (min-width: ${BREAKPOINT_MIN_WIDTHS[breakpoint]}px) { ${rules.join(' ')} }`];
    }).join('\n');
}
