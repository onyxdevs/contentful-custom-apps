import { TextLink } from '@contentful/f36-components';
import { ArrowSquareOutIcon } from '@contentful/f36-icons';
import type { ReactElement } from 'react';

import {
    InheritSelect,
    ResponsiveEditor,
    setResponsiveProperty,
    useFieldValue,
    type IBreakpointTableColumn,
} from '@custom-apps/shared';
import type { IAlignment, TAlignmentValue } from '@custom-apps/types';

import { ALIGNMENT_OPTIONS } from './options';

const docsLink = (label: string, href: string): ReactElement => (
    <TextLink href={href} target="_blank" rel="noopener noreferrer" icon={<ArrowSquareOutIcon />} alignIcon="end">
        {label}
    </TextLink>
);

const COLUMNS: readonly IBreakpointTableColumn<keyof IAlignment>[] = [
    { key: 'direction', label: 'Direction' },
    {
        key: 'cross',
        label: 'Cross axis',
        header: docsLink('Cross axis', 'https://developer.mozilla.org/en-US/docs/Glossary/Cross_Axis'),
    },
    {
        key: 'main',
        label: 'Main axis',
        header: docsLink('Main axis', 'https://developer.mozilla.org/en-US/docs/Glossary/Main_Axis'),
    },
    { key: 'text', label: 'Text' },
];

export function AlignmentEditor(): ReactElement {
    const { value, setValue, isDisabled } = useFieldValue<TAlignmentValue>();

    return (
        <ResponsiveEditor
            title="Alignment values"
            caption="Alignment per screen size"
            columns={COLUMNS}
            help="With the direction “Row”, the main axis is horizontal and the cross axis is vertical. With “Column” the two are swapped."
            renderCell={(breakpoint, property, label) => (
                <InheritSelect
                    label={label}
                    breakpoint={breakpoint}
                    isDisabled={isDisabled}
                    value={value?.[breakpoint]?.[property]}
                    options={ALIGNMENT_OPTIONS[property]}
                    onChange={(next) =>
                        setValue(
                            setResponsiveProperty<IAlignment, keyof IAlignment>(
                                value,
                                breakpoint,
                                property,
                                next as IAlignment[keyof IAlignment],
                            ),
                        )
                    }
                />
            )}
        />
    );
}
