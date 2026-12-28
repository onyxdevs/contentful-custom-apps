import type { Entry } from '@contentful/app-sdk';
import { useState, useSyncExternalStore } from 'react';

import type { IEntrySource } from '../entries.types';
import { createEntryStore } from './entryStore';
import type { TEntrySdk } from './sdk';

/** The space's own entries: chosen in Contentful's picker, opened in its slide-in editor. */
export function useContentfulEntries(sdk: TEntrySdk, contentTypes: string[] | undefined): IEntrySource {
    const [store] = useState(() => createEntryStore(sdk.cma, [sdk.field.locale, sdk.locales.default]));

    useSyncExternalStore(store.subscribe, store.version);

    return {
        find: store.find,
        choose: async () => {
            const chosen = await sdk.dialogs.selectMultipleEntries<Entry>({
                locale: sdk.field.locale,
                ...(contentTypes && { contentTypes }),
            });
            const ids = (chosen ?? []).map(({ sys }) => sys.id);

            // One may have been created or changed in the picker since it was last read
            ids.forEach(store.reload);

            return ids;
        },
        edit: async (id) => {
            await sdk.navigator.openEntry(id, { slideIn: { waitForClose: true } });
            store.reload(id);
        },
    };
}
