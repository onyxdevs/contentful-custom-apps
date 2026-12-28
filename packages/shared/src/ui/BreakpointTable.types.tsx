import type { ReactNode } from 'react';

import type { TBreakpoint } from '@custom-apps/types';

export interface IBreakpointTableColumn<TKey extends string> {
    key: TKey;
    /** Header text; also used to build each input's accessible label. */
    label: string;
    /** Optional richer header (for example a link to documentation). */
    header?: ReactNode;
}

export interface IBreakpointTableProps<TKey extends string> {
    /** Names the table for assistive technology. */
    caption: string;
    columns: readonly IBreakpointTableColumn<TKey>[];
    /**
     * Renders the control for one breakpoint and column. `label` is the accessible
     * name to give it ("Direction, tablets and up").
     */
    renderCell: (breakpoint: TBreakpoint, column: TKey, label: string) => ReactNode;
}
