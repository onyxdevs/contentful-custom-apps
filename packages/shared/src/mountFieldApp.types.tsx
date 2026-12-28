import type { IPlaygroundSample } from './playground/Playground.types';

export interface IMountFieldAppOptions {
    /** App name, shown in the local playground. */
    title: string;
    /** Short id used to keep the playground value in localStorage. */
    id: string;
    /** Ready-made values offered in the playground. */
    samples?: readonly IPlaygroundSample[];
}
