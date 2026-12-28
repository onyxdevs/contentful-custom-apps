export type TValues = Record<string, unknown>;

export interface ILink {
    sys: { type: 'Link'; linkType: string; id: string };
}

export interface IOptions {
    value?: unknown;
    /** The locale the editor is opened in; the default locale is `en-US`. */
    locale?: string;
    isDisabled?: boolean;
    /** Locales of a localized layout field, and the layout each other one holds. */
    layoutLocales?: string[];
    otherLayouts?: TValues;
    /** What stands where the reference list belongs. */
    list?: 'entries' | 'missing' | 'text';
    listLocales?: string[];
    listValues?: TValues;
    accepts?: string[];
}

export interface IGetMany {
    query: Record<string, string | number>;
}
