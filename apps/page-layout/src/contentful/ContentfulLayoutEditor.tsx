/** Page Layout inside Contentful: the space's own entries, and the list of references beside the layout. */
import { Flex, Note } from '@contentful/f36-components';
import { useMemo, useState, type ReactElement } from 'react';

import { FieldSdkProvider, useFieldSdk } from '@custom-apps/shared';

import { LayoutEditor } from '../LayoutEditor';
import { openFullScreen } from './fullScreen';
import { acceptedContentTypes, findReferenceList, keepingList, listIdOf } from './referenceList';
import type { IContentfulSdk } from './sdk';
import { useContentfulEntries } from './useContentfulEntries';

export function ContentfulLayoutEditor(): ReactElement {
    // Inside Contentful the provider holds the whole SDK, of which the shared type names a part
    const sdk = useFieldSdk() as IContentfulSdk;
    const [isStale, setIsStale] = useState(false);
    const list = findReferenceList(sdk);
    const fieldSdk = useMemo(() => (list ? keepingList(sdk, list, setIsStale) : sdk), [sdk]);
    const accepted = list && acceptedContentTypes(list);
    const entries = useContentfulEntries(sdk, accepted);
    const listId = listIdOf(sdk.field.id);

    return (
        <Flex flexDirection="column" gap="spacingS">
            <FieldSdkProvider sdk={fieldSdk}>
                <LayoutEditor
                    entries={entries}
                    onFullScreen={() => void openFullScreen(sdk.dialogs, fieldSdk.field, accepted, entries.edit!)}
                />
            </FieldSdkProvider>

            {!list && (
                <Note variant="neutral" title="Entries may not come with this page">
                    The API does not follow links inside a JSON field. Add a field with the ID «{listId}», of type
                    References (many entries), to this content type
                    {sdk.entry.fields[listId] && ', in place of the one that has that ID and another type'}. The editor
                    then keeps it in step with the layout.
                </Note>
            )}
            {isStale && (
                <Note variant="warning" title={`«${listId}» is out of date`}>
                    The layout is saved, but its list of references could not be written. The next change tries again.
                </Note>
            )}
        </Flex>
    );
}
