import { mountFieldApp } from '@field-apps/shared';
import type { TSpacingValue } from '@field-apps/types';

import { SpacingEditor } from './SpacingEditor';

const growingPadding: TSpacingValue = {
    xs: { top: '16px', right: '16px', bottom: '16px', left: '16px' },
    lg: { top: '3rem', bottom: '3rem' },
};

mountFieldApp(SpacingEditor, {
    title: 'Grid Spacing',
    id: 'grid-spacing',
    samples: [{ label: 'growing padding', value: growingPadding }],
});
