import { Select } from '@contentful/f36-components';
import type { ReactElement } from 'react';

import type { TBreakpoint } from '@custom-apps/types';

import { inheritLabel } from './breakpoints';

export interface IInheritSelectOption {
    value: string;
    label: string;
}

interface IInheritSelectProps {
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

/** A dropdown whose first choice means "not set here": "Default" on `xs`, "Inherit" above it. */
export function InheritSelect({
    label,
    breakpoint,
    value,
    options,
    isDisabled,
    onChange,
}: IInheritSelectProps): ReactElement {
    return (
        <Select
            aria-label={label}
            isDisabled={isDisabled}
            value={value ?? ''}
            onChange={(event) => onChange(event.target.value || undefined)}
        >
            <Select.Option value="">{inheritLabel(breakpoint)}</Select.Option>
            {options.map((option) => (
                <Select.Option key={option.value} value={option.value}>
                    {option.label}
                </Select.Option>
            ))}
        </Select>
    );
}
