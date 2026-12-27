import { mountFieldApp } from '@custom-apps/shared';
import type { TColumnResponsivenessValue } from '@custom-apps/types';

import { ResponsivenessEditor } from './ResponsivenessEditor';

const centeredHalf: TColumnResponsivenessValue = {
    xs: { span: 12 },
    md: { span: 6, offset: 3 },
    xl: { span: 4, offset: 0, order: 2 },
};

mountFieldApp(ResponsivenessEditor, {
    title: 'Grid Column Responsiveness',
    id: 'grid-column-responsiveness',
    samples: [{ label: 'centered half', value: centeredHalf }],
});
