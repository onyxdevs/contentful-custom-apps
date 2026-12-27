import { mountFieldApp } from '@field-apps/shared';
import type { ITableValue } from '@field-apps/types';

import { TableEditor } from './TableEditor';

const sizeGuide: ITableValue = {
    rows: [
        ['Size', 'EU', 'UK'],
        ['Small', '36', '8'],
        ['Medium', '38', '10'],
    ],
    headerRow: true,
    headerColumn: true,
};

mountFieldApp(TableEditor, {
    title: 'Table',
    id: 'table',
    samples: [{ label: 'size guide', value: sizeGuide }],
});
