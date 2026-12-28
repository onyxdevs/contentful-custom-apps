import { Note } from '@contentful/f36-components';
import type { ReactElement } from 'react';

import { BreakpointTable } from './BreakpointTable';
import { EditorAccordion } from './EditorAccordion';
import type { IResponsiveEditorProps } from './ResponsiveEditor.types';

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
