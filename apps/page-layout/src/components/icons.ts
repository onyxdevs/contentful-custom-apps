/**
 * The icons Forma 36 does not have, made as Forma makes its own: from Phosphor, the set its icons come from,
 * through its own wrapper. An icon Forma has is taken from Forma.
 */
import { generateForma36Icon } from '@contentful/f36-icon';
import {
    AlignCenterVerticalIcon as AlignCenterVertical,
    AlignTopIcon as AlignTop,
    ArrowsOutLineHorizontalIcon as ArrowsOutLineHorizontal,
    ArrowsOutLineVerticalIcon as ArrowsOutLineVertical,
} from '@phosphor-icons/react';

export const AlignTopIcon = generateForma36Icon(AlignTop);
export const AlignCenterVerticalIcon = generateForma36Icon(AlignCenterVertical);
export const ArrowsOutLineHorizontalIcon = generateForma36Icon(ArrowsOutLineHorizontal);
export const ArrowsOutLineVerticalIcon = generateForma36Icon(ArrowsOutLineVertical);
