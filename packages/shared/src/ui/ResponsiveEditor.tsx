import { Note } from '@contentful/f36-components';
import type { ReactElement, ReactNode } from 'react';

import type { TBreakpoint } from '@custom-apps/types';

import { BreakpointTable, type IBreakpointTableColumn } from './BreakpointTable';
import { EditorAccordion } from './EditorAccordion';

interface IResponsiveEditorProps<TKey extends string> {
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

/**
 * The layout shared by the per-breakpoint editors: a collapsible frame, a help
 * note, the breakpoint table, and an error note when some input was not saved.
 */
export function ResponsiveEditor<TKey extends string>({
    title,
    caption,
    columns,
    renderCell,
    help,
    error,
}: IResponsiveEditorProps<TKey>): ReactElement {
    return (
        <EditorAccordion title={title}>
            <Note variant="neutral">
                {help} Anything left on “Inherit” keeps the value of the nearest smaller screen.
            </Note>

            <BreakpointTable caption={caption} columns={columns} renderCell={renderCell} />

            {error !== undefined && <Note variant="negative">{error} The highlighted value has not been saved.</Note>}
        </EditorAccordion>
    );
}
