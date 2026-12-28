export interface IEntrySummary {
    id: string;
    title: string;
    kind: 'picture' | 'text';
    contentType: string;
    status: 'draft' | 'changed' | 'published' | 'archived';
    description?: string;
    /** What the canvas draws for a picture: any CSS `background`. */
    background?: string;
    /** Address of a small image on an entry that is not a picture. */
    thumbnail?: string;
}

/** An entry's facts; `'loading'` while they are on the way, `undefined` for an id the source does not know. */
export type TFoundEntry = IEntrySummary | 'loading' | undefined;

export interface IEntrySource {
    find: (id: string) => TFoundEntry;
    /** What «Add content» offers as a menu. A source without it has `choose`. */
    list?: readonly IEntrySummary[];
    /** Opens a picker and resolves to the chosen ids, none if it was cancelled. */
    choose?: () => Promise<string[]>;
    /** Opens an entry for editing. */
    edit?: (id: string) => Promise<void>;
}
