import { Accordion, Flex } from '@contentful/f36-components';
import type { ReactElement, ReactNode } from 'react';

interface IEditorAccordionProps {
    /** Text of the bar that expands and collapses the editor. */
    title: string;
    children: ReactNode;
}

/**
 * The collapsible frame every editor sits in. Editors start collapsed so a long
 * entry form stays short until the user opens the one they need.
 */
export function EditorAccordion({ title, children }: IEditorAccordionProps): ReactElement {
    return (
        <Accordion>
            <Accordion.Item title={title}>
                <Flex flexDirection="column" gap="spacingM">
                    {children}
                </Flex>
            </Accordion.Item>
        </Accordion>
    );
}
