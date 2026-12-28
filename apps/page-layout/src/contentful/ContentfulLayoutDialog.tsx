/** Page Layout in a dialog of Contentful's: the same editor, as large as the window lets it be. */
import type { DialogAppSDK } from '@contentful/app-sdk';
import { Box } from '@contentful/f36-components';
import { useEffect, useMemo, useState, type ReactElement } from 'react';

import { FieldSdkProvider, type IFieldSdk } from '@custom-apps/shared';

import type { IEntrySource } from '../entries.types';
import { LayoutEditor } from '../LayoutEditor';
import { fieldOverChannel } from './fullScreen';
import type { IFullScreenParameters, IFullScreenResult } from './fullScreen.types';
import type { TEntrySdk } from './sdk';
import { useContentfulEntries } from './useContentfulEntries';

export function ContentfulLayoutDialog({ sdk }: { sdk: DialogAppSDK }): ReactElement {
    const parameters = sdk.parameters.invocation as unknown as IFullScreenParameters;
    const [fieldSdk, setFieldSdk] = useState<IFieldSdk>();
    const entrySdk = useMemo(
        (): TEntrySdk => ({
            field: { locale: parameters.locale },
            cma: sdk.cma,
            dialogs: sdk.dialogs,
            navigator: sdk.navigator,
            locales: sdk.locales,
        }),
        [sdk],
    );
    const found = useContentfulEntries(entrySdk, parameters.contentTypes);
    // Contentful's slide-in would open behind this dialog: the editor in the field opens it and brings the dialog back
    const entries: IEntrySource = {
        ...found,
        edit: async (id) => sdk.close({ edit: id } satisfies IFullScreenResult),
    };

    useEffect(() => {
        const { field, close } = fieldOverChannel(parameters);

        setFieldSdk({ field, window: sdk.window });

        return close;
    }, [sdk]);

    return (
        <Box padding="spacingL">
            {fieldSdk && (
                <FieldSdkProvider sdk={fieldSdk}>
                    <LayoutEditor entries={entries} />
                </FieldSdkProvider>
            )}
        </Box>
    );
}
