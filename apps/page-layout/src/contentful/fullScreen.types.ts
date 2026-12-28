import type { IFieldSdk } from '@custom-apps/shared';

export type TField = IFieldSdk['field'];

/** What the dialog is opened with. An empty field has no `value`. */
export interface IFullScreenParameters {
    channel: string;
    fieldId: string;
    locale: string;
    value?: unknown;
    isDisabled: boolean;
    contentTypes?: string[];
}

/** What the dialog closes with when an entry is to be edited: Contentful's slide-in would open behind it. */
export interface IFullScreenResult {
    edit: string;
}

export type TMessage =
    /** From the dialog: store this, or empty the field when there is no value. */
    | { type: 'write'; id: number; value?: unknown }
    /** From the field: how that write ended. */
    | { type: 'written'; id: number; isStored: boolean }
    /** From the field: what it holds now. */
    | { type: 'value'; value?: unknown }
    | { type: 'disabled'; isDisabled: boolean };
