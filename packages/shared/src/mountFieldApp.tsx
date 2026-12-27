import { init, locations, type FieldAppSDK, type KnownAppSDK } from '@contentful/app-sdk';
import { GlobalStyles, Note } from '@contentful/f36-components';
import { StrictMode, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';

import type { IPlaygroundSample } from './playground/Playground';
import { FieldSdkProvider } from './sdk/FieldSdkProvider';

interface IMountFieldAppOptions {
    /** App name, shown in the local playground. */
    title: string;
    /** Short id used to keep the playground value in localStorage. */
    id: string;
    /** Ready-made values offered in the playground. */
    samples?: readonly IPlaygroundSample[];
}

/**
 * Entry point shared by every app.
 *
 * Inside Contentful (the app runs in an iframe) it connects to the App SDK and
 * renders the editor. Opened directly in a browser tab there is no Contentful to
 * talk to, so it renders the playground instead; that code is loaded on demand
 * and never downloaded inside Contentful.
 */
export function mountFieldApp(editor: ComponentType, options: IMountFieldAppOptions): void {
    const Editor = editor;
    const container = document.getElementById('root');

    if (!container) {
        throw new Error('Missing #root element.');
    }

    const root = createRoot(container);
    const isInsideContentful = window.self !== window.top;

    if (!isInsideContentful) {
        void import('./playground/Playground').then((playgroundModule) => {
            const { Playground } = playgroundModule;

            root.render(
                <StrictMode>
                    <GlobalStyles />
                    <Playground
                        title={options.title}
                        storageKey={options.id}
                        editor={Editor}
                        samples={options.samples}
                    />
                </StrictMode>,
            );
        });

        return;
    }

    init((sdk: KnownAppSDK) => {
        const isField = sdk.location.is(locations.LOCATION_ENTRY_FIELD);

        root.render(
            <StrictMode>
                <GlobalStyles />
                {isField ? (
                    <FieldSdkProvider sdk={sdk as FieldAppSDK}>
                        <Editor />
                    </FieldSdkProvider>
                ) : (
                    <Note variant="warning" title="Unsupported location">
                        {options.title} is a field editor. Assign it to a JSON object field in your content model.
                    </Note>
                )}
            </StrictMode>,
        );
    });
}
