import type { TFoundEntry } from '../entries.types';

export interface IEntryStore {
    find: (id: string) => TFoundEntry;
    /** Reads an entry again; what is known of it stays on screen meanwhile. */
    reload: (id: string) => void;
    subscribe: (listener: () => void) => () => void;
    /** Changes whenever `find` may answer differently. */
    version: () => number;
}
