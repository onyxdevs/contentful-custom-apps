/** The words the editor uses for an item and for how it lies among the others. */
import type { IGridPlace, TLayoutItem } from '@custom-apps/types';

import { isGroup, isOver, isOverlapping } from './resolve';

/** Groups are not named in the stored value: they are counted in list order. */
export const groupNumber = (items: readonly TLayoutItem[], index: number): number =>
    items.slice(0, index + 1).filter(isGroup).length;

export const spokenPlace = (place: IGridPlace | undefined): string =>
    place ? `, columns ${place.column[0]} to ${place.column[1]}, rows ${place.row[0]} to ${place.row[1]}` : '';

/**
 * «above Backdrop», «under group 1» or «nothing overlaps»: the nearest item the
 * selected one lies on, or else the nearest that lies on it.
 */
export function layerText(
    places: readonly (IGridPlace | undefined)[],
    layers: readonly number[],
    index: number,
    nameOf: (index: number) => string,
): string {
    const own = places[index];
    // Everything that shares a cell with it, from the bottom of the pile to the top
    const pile = places
        .flatMap((place, position) => (own && place && isOverlapping(own, place) ? [position] : []))
        .sort((one, other) => (isOver(layers, one, other) ? 1 : -1));
    const height = pile.indexOf(index);
    const [below, above] = [pile[height - 1], pile[height + 1]];

    if (below !== undefined) return `above ${nameOf(below)}`;

    return above === undefined ? 'nothing overlaps' : `under ${nameOf(above)}`;
}
