import type { ComponentType } from 'react';

export interface IPlaygroundSample {
    label: string;
    value: unknown;
}

export interface IPlaygroundProps {
    /** App name shown in the heading. */
    title: string;
    /** Namespaces the value kept in localStorage, so each app remembers its own. */
    storageKey: string;
    /** The editor component to run. */
    editor: ComponentType;
    /** Ready-made values to load with one click. */
    samples?: readonly IPlaygroundSample[];
}
