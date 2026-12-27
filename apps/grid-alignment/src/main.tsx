import { mountFieldApp } from '@field-apps/shared';
import type { TAlignmentValue } from '@field-apps/types';

import { AlignmentEditor } from './AlignmentEditor';

const centeredFromTablet: TAlignmentValue = {
    xs: { direction: 'column', text: 'center' },
    md: { direction: 'row', cross: 'center', main: 'space-between', text: 'start' },
};

mountFieldApp(AlignmentEditor, {
    title: 'Grid Alignment',
    id: 'grid-alignment',
    samples: [{ label: 'centered row', value: centeredFromTablet }],
});
