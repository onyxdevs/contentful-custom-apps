import { Select } from '@contentful/f36-components';
import type { ReactElement } from 'react';

import { inheritLabel } from './breakpoints';
import type { IInheritSelectProps } from './InheritSelect.types';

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
