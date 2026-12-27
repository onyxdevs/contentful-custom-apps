import type { FieldAppSDK } from '@contentful/app-sdk';

/**
 * The part of Contentful's field SDK these apps use. Keeping it this narrow is
 * what lets the playground and the tests stand in for Contentful with a small mock.
 */
export interface IFieldSdk {
    field: Pick<
        FieldAppSDK['field'],
        | 'id'
        | 'locale'
        | 'getValue'
        | 'setValue'
        | 'removeValue'
        | 'onValueChanged'
        | 'getIsDisabled'
        | 'onIsDisabledChanged'
    >;
    window: Pick<FieldAppSDK['window'], 'startAutoResizer' | 'stopAutoResizer'>;
}
