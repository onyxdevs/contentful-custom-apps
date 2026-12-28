import type { ReactNode } from 'react';

export interface IEditorAccordionProps {
    /** Text of the bar that expands and collapses the editor. */
    title: string;
    children: ReactNode;
}
