import type { ReactNode } from 'react';

import type { TBreakpoint } from '@custom-apps/types';

import type { IBreakpointTableColumn } from './BreakpointTable.types';

export interface IResponsiveEditorProps<TKey extends string> {
    /** Accordion title, e.g. "Spacing values". */
    title: string;
    /** Names the table for assistive technology. */
    caption: string;
    columns: readonly IBreakpointTableColumn<TKey>[];
    renderCell: (breakpoint: TBreakpoint, column: TKey, label: string) => ReactNode;
    /** Editor-specific guidance, shown before the shared sentence about inheritance. */
    help?: ReactNode;
    /** What is wrong with the highlighted input, if any. Shown below the table. */
    error?: string;
}
