/**
 * Contentful follows links in reference, media and rich text fields, not in JSON, so an entry named
 * only in the layout may not come with the page. A list of references beside the layout names them all.
 */
import type { IFieldSdk } from '@custom-apps/shared';

import { isLayout } from '../layout/isLayout';
import { isGroup } from '../layout/resolve';
import type { TReferenceList, IEntryLink } from './referenceList.types';
import type { IContentfulSdk } from './sdk';

/** By convention: the layout field's id followed by `Entries`. */
export const listIdOf = (layoutId: string): string => `${layoutId}Entries`;

export function findReferenceList(sdk: IContentfulSdk): TReferenceList | undefined {
    const field = sdk.entry.fields[listIdOf(sdk.field.id)];

    return field?.type === 'Array' && field.items.type === 'Link' && field.items.linkType === 'Entry'
        ? field
        : undefined;
}

/** The content types the list accepts, when it is restricted to some. */
export const acceptedContentTypes = (list: TReferenceList): string[] | undefined =>
    list.items.validations?.find((validation) => validation.linkContentType)?.linkContentType;

const entryIds = (value: unknown): string[] =>
    isLayout(value)
        ? (value.items ?? []).flatMap((item) => (isGroup(item) ? item.items.map(({ entry }) => entry) : [item.entry]))
        : [];

/**
 * The field SDK the editor writes through: every change it stores is followed into the list.
 * `report` is told whether the list is out of date because writing it failed.
 */
export function keepingList(sdk: IContentfulSdk, list: TReferenceList, report: (isStale: boolean) => void): IFieldSdk {
    const { field } = sdk;
    const layout = sdk.entry.fields[field.id]!;
    let isStale = false;

    const write = async (locale: string, ids: readonly string[]): Promise<void> => {
        const held = (list.getValue(locale) ?? []) as IEntryLink[];

        // After a failed write the SDK still holds what the server never got, so it says nothing
        if (!isStale && JSON.stringify(held.map(({ sys }) => sys.id)) === JSON.stringify(ids)) return;

        if (ids.length === 0) {
            await list.removeValue(locale);
        } else {
            await list.setValue(
                ids.map((id): IEntryLink => ({ sys: { type: 'Link', linkType: 'Entry', id } })),
                locale,
            );
        }
    };

    const follow = async (): Promise<void> => {
        // A list that is not localized is shared by every language of the layout
        const isShared = list.locales.length === 1;
        const sources = isShared ? layout.locales : [field.locale];
        // A layout that is not localized serves every language of the list
        const targets = !isShared && layout.locales.length > 1 ? [field.locale] : list.locales;
        const ids = [
            ...new Set(
                sources.flatMap((locale) =>
                    entryIds(locale === field.locale ? field.getValue() : layout.getValue(locale)),
                ),
            ),
        ];

        try {
            await Promise.all(targets.map((locale) => write(locale, ids)));
            isStale = false;
        } catch {
            isStale = true;
        }

        report(isStale);
    };

    return {
        window: sdk.window,
        field: {
            id: field.id,
            locale: field.locale,
            getValue: () => field.getValue(),
            setValue: async (next) => {
                const stored = await field.setValue(next);

                void follow();

                return stored;
            },
            removeValue: async () => {
                await field.removeValue();
                void follow();
            },
            onValueChanged: (listener) => field.onValueChanged(listener),
            getIsDisabled: () => field.getIsDisabled(),
            onIsDisabledChanged: (listener) => field.onIsDisabledChanged(listener),
        },
    };
}
