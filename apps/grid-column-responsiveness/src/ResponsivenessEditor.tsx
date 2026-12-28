import { TextInput } from '@contentful/f36-components';
import type { ReactElement } from 'react';

import {
    InheritSelect,
    ResponsiveEditor,
    inheritLabel,
    setResponsiveProperty,
    useFieldValue,
    useInvalidDrafts,
    type IBreakpointTableColumn,
} from '@custom-apps/shared';
import type { IColumnResponsiveness, TBreakpoint, TColumnResponsivenessValue } from '@custom-apps/types';

import {
    OFFSET_OPTIONS,
    SPAN_OPTIONS,
    VISIBILITY_OPTIONS,
    hideToChoice,
    parseHide,
    parseOffset,
    parseOrder,
    parseSpan,
    toChoices,
} from './options';
import type { TProperty } from './ResponsivenessEditor.types';

const COLUMNS: readonly IBreakpointTableColumn<TProperty>[] = [
    { key: 'span', label: 'Width' },
    { key: 'offset', label: 'Offset' },
    { key: 'order', label: 'Order' },
    { key: 'hide', label: 'Visibility' },
];

const SPAN_CHOICES = toChoices(SPAN_OPTIONS);
const OFFSET_CHOICES = toChoices(OFFSET_OPTIONS);

export function ResponsivenessEditor(): ReactElement {
    const { value, setValue, isDisabled } = useFieldValue<TColumnResponsivenessValue>();
    // Order text that is not a whole number yet ("-", "1.5")
    const { drafts, setDraft, hasDrafts } = useInvalidDrafts<TBreakpoint>();

    const update = <TKey extends TProperty>(
        breakpoint: TBreakpoint,
        property: TKey,
        next: IColumnResponsiveness[TKey] | undefined,
    ): void => setValue(setResponsiveProperty<IColumnResponsiveness, TKey>(value, breakpoint, property, next));

    const handleOrderChange = (breakpoint: TBreakpoint, raw: string): void => {
        const order = parseOrder(raw);

        setDraft(breakpoint, order === null ? raw : undefined);

        if (order !== null) {
            update(breakpoint, 'order', order);
        }
    };

    const renderCell = (breakpoint: TBreakpoint, property: TProperty, label: string): ReactElement => {
        const current = value?.[breakpoint];
        const select = { label, breakpoint, isDisabled };

        switch (property) {
            case 'span':
                return (
                    <InheritSelect
                        {...select}
                        value={current?.span?.toString()}
                        options={SPAN_CHOICES}
                        onChange={(choice) => update(breakpoint, 'span', parseSpan(choice))}
                    />
                );
            case 'offset':
                return (
                    <InheritSelect
                        {...select}
                        value={current?.offset?.toString()}
                        options={OFFSET_CHOICES}
                        onChange={(choice) => update(breakpoint, 'offset', parseOffset(choice))}
                    />
                );
            case 'order':
                return (
                    <TextInput
                        aria-label={label}
                        isDisabled={isDisabled}
                        inputMode="numeric"
                        placeholder={inheritLabel(breakpoint)}
                        value={drafts[breakpoint] ?? current?.order?.toString() ?? ''}
                        isInvalid={drafts[breakpoint] !== undefined}
                        onChange={(event) => handleOrderChange(breakpoint, event.target.value)}
                    />
                );
            case 'hide':
                return (
                    <InheritSelect
                        {...select}
                        value={hideToChoice(current?.hide)}
                        options={VISIBILITY_OPTIONS}
                        onChange={(choice) => update(breakpoint, 'hide', parseHide(choice))}
                    />
                );
        }
    };

    return (
        <ResponsiveEditor
            title="Responsiveness values"
            caption="Column layout per screen size"
            columns={COLUMNS}
            renderCell={renderCell}
            help="A row has 12 columns. Order takes a whole number; lower numbers come first."
            error={hasDrafts ? 'Order must be a whole number, such as 2 or -1.' : undefined}
        />
    );
}
