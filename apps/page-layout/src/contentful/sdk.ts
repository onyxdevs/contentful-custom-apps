import type { FieldAppSDK } from '@contentful/app-sdk';

import type { IFieldSdk } from '@custom-apps/shared';

type TCma = FieldAppSDK['cma'];

/** The part of Contentful's field SDK this app uses on top of what every editor does. */
export interface IContentfulSdk extends IFieldSdk {
    entry: Pick<FieldAppSDK['entry'], 'fields'>;
    cma: {
        entry: Pick<TCma['entry'], 'getMany'>;
        asset: Pick<TCma['asset'], 'getMany'>;
        contentType: Pick<TCma['contentType'], 'getMany'>;
    };
    dialogs: Pick<FieldAppSDK['dialogs'], 'selectMultipleEntries' | 'openCurrentApp'>;
    navigator: Pick<FieldAppSDK['navigator'], 'openEntry'>;
    locales: Pick<FieldAppSDK['locales'], 'default'>;
}

/** What reading, choosing and opening entries takes: the field's editor has it, and so has a dialog. */
export type TEntrySdk = Pick<IContentfulSdk, 'cma' | 'navigator' | 'locales'> & {
    field: Pick<IFieldSdk['field'], 'locale'>;
    dialogs: Pick<FieldAppSDK['dialogs'], 'selectMultipleEntries'>;
};
