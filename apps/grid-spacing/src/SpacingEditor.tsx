import { TextInput } from '@contentful/f36-components';
import type { ReactElement } from 'react';

import {
    ResponsiveEditor,
    inheritLabel,
    setResponsiveProperty,
    useFieldValue,
    useInvalidDrafts,
    type IBreakpointTableColumn,
} from '@custom-apps/shared';
import type { TBreakpoint, TSpacing, TSpacingSide, TSpacingValue } from '@custom-apps/types';

import { isCssSpacing } from './cssLength';
import type { TCellKey } from './SpacingEditor.types';

const COLUMNS: readonly IBreakpointTableColumn<TSpacingSide>[] = [
    { key: 'top', label: 'Top' },
    { key: 'right', label: 'Right' },
    { key: 'bottom', label: 'Bottom' },
    { key: 'left', label: 'Left' },
];

export function SpacingEditor(): ReactElement {
    const { value, setValue, isDisabled } = useFieldValue<TSpacingValue>();
    // Text that is not a valid CSS value yet ("1", "10p")
    const { drafts, setDraft, hasDrafts } = useInvalidDrafts<TCellKey>();

    const handleChange = (breakpoint: TBreakpoint, side: TSpacingSide, raw: string): void => {
        const text = raw.trim();
        const isValid = text === '' || isCssSpacing(text);

        setDraft(`${breakpoint}.${side}`, isValid ? undefined : raw);

        if (isValid) {
            setValue(setResponsiveProperty<TSpacing, TSpacingSide>(value, breakpoint, side, text || undefined));
        }
    };

    return (
        <ResponsiveEditor
            title="Spacing values"
            caption="Spacing per screen size"
            columns={COLUMNS}
            help="Use a number with a unit (px, rem, em, %, vw, vh…), 0, or auto."
            error={hasDrafts ? 'Use a number with a unit, such as 16px, 1.5rem or 5%.' : undefined}
            renderCell={(breakpoint, side, label) => {
                const draft = drafts[`${breakpoint}.${side}`];

                return (
                    <TextInput
                        aria-label={label}
                        isDisabled={isDisabled}
                        placeholder={inheritLabel(breakpoint)}
                        value={draft ?? value?.[breakpoint]?.[side] ?? ''}
                        isInvalid={draft !== undefined}
                        onChange={(event) => handleChange(breakpoint, side, event.target.value)}
                    />
                );
            }}
        />
    );
}
