import type { TBreakpoint } from '@custom-apps/types';

import type { IEntrySource } from '../entries.types';

export interface IToolbarProps {
    breakpoint: TBreakpoint;
    onBreakpoint: (breakpoint: TBreakpoint) => void;
    entries: IEntrySource;
    /** Number of the group a new entry goes into, if one is selected. */
    group: number | undefined;
    isDisabled: boolean;
    onAddEntry: (id: string) => void;
    /** For a source without a menu: opens its picker. */
    onChooseEntries: () => void;
    onAddGroup: () => void;
    /** Whether the grid's settings are shown. */
    isGridOpen: boolean;
    onGrid: () => void;
    /** Shows the editor large. Absent where it already is, or where nothing can. */
    onFullScreen?: () => void;
}
