export interface IInvalidDrafts<TKey extends string> {
    /** The invalid text typed into each input, by input key. Valid inputs are absent. */
    drafts: Partial<Record<TKey, string>>;
    /** Remembers invalid text for an input, or forgets it when `text` is `undefined`. */
    setDraft: (key: TKey, text: string | undefined) => void;
    hasDrafts: boolean;
}
