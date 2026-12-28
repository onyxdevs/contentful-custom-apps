import '@contentful/f36-tokens/dist/css/index.css';

import { mountFieldApp } from '@custom-apps/shared';

import { ContentfulLayoutDialog } from './contentful/ContentfulLayoutDialog';
import { ContentfulLayoutEditor } from './contentful/ContentfulLayoutEditor';
import { PlaygroundLayoutEditor } from './PlaygroundLayoutEditor';
import { cardsOverPicture, hero, threeFeatures } from './samples';

// Inside Contentful's iframe the entries are the space's own; the playground has samples
mountFieldApp(window.self === window.top ? PlaygroundLayoutEditor : ContentfulLayoutEditor, {
    title: 'Page Layout',
    id: 'page-layout',
    dialog: ContentfulLayoutDialog,
    samples: [
        { label: 'Hero', value: hero },
        { label: 'Three features', value: threeFeatures },
        { label: 'Cards over a picture', value: cardsOverPicture },
    ],
});
