import type { TBreakpoint } from '@custom-apps/types';

export interface IInheritSelectOption {
    value: string;
    label: string;
}

export interface IInheritSelectProps {
    /** Accessible name, as given by `BreakpointTable`'s `renderCell`. */
    label: string;
    breakpoint: TBreakpoint;
    /** The chosen option's value, or `undefined` when nothing is set at this breakpoint. */
    value: string | undefined;
    options: readonly IInheritSelectOption[];
    isDisabled: boolean;
    /** Called with the chosen value, or `undefined` when the user picks "Inherit". */
    onChange: (value: string | undefined) => void;
}
