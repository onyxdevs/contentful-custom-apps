/** A column's or row's size on the edge of the canvas, and the small form that changes it. */
import { Flex, FormControl, Popover, Select, TextInput } from '@contentful/f36-components';
import { useId, useState, type ReactElement } from 'react';

import type { TGridTrack } from '@custom-apps/types';

import { parseTrack, toRange, TRACK_OF_KIND, trackLabel, trackParts } from '../layout/track';
import type { TTrackKind } from '../layout/track.types';
import styles from '../LayoutEditor.module.css';
import type { ITrackSizeProps } from './TrackSize.types';

const KINDS: readonly { kind: TTrackKind; label: string }[] = [
    { kind: 'share', label: 'A share of the space left' },
    { kind: 'content', label: 'As large as its content' },
    { kind: 'fixed', label: 'A fixed size' },
    { kind: 'range', label: 'Between two sizes' },
];

const CONTENT: readonly { keyword: string; label: string }[] = [
    { keyword: 'auto', label: 'Its content, and what is left over' },
    { keyword: 'min-content', label: 'Its content at its narrowest' },
    { keyword: 'max-content', label: 'Its content on one line' },
];

/** The boxes of each kind, and the track their texts make. A text that makes none is flagged and kept here. */
const BOXES = {
    share: [{ part: 'share', label: 'Share', help: 'A number above 0, like 2.' }],
    fixed: [{ part: 'length', label: 'Size', help: 'A length, like 300px or 20rem.' }],
    range: [
        { part: 'smallest', label: 'At least', help: 'A length, or auto.' },
        { part: 'largest', label: 'At most', help: 'A length, auto, or a share like 1fr.' },
    ],
    content: [],
} as const;

export function TrackSize({ axis, index, track, middle, isDisabled, onChange }: ITrackSizeProps): ReactElement {
    const [isOpen, setIsOpen] = useState(false);
    // What is in a box while it makes no size: «30» on the way to «300px»
    const [drafts, setDrafts] = useState<Readonly<Record<string, string>>>({});
    const id = useId();
    const one = axis === 'columns' ? 'Column' : 'Row';
    const parts = trackParts(track);
    const texts: Readonly<Record<string, string>> = { ...(parts as unknown as Record<string, string>), ...drafts };

    const type = (part: string, text: string): void => {
        const typed = { ...texts, [part]: text.trim() };
        const next: TGridTrack | undefined =
            parts.kind === 'range'
                ? parseTrack(toRange(typed.smallest ?? '', typed.largest ?? ''))
                : parseTrack(typed[part] ?? '');
        // A share is a number and a fixed size is not: «2» in the size box is not a size
        const isOfKind = next !== undefined && trackParts(next).kind === parts.kind;

        setDrafts(isOfKind ? {} : { ...drafts, [part]: text });

        if (isOfKind) onChange(next);
    };

    return (
        <Popover
            isOpen={isOpen}
            placement={axis === 'columns' ? 'bottom' : 'right'}
            onClose={() => {
                setIsOpen(false);
                setDrafts({});
            }}
        >
            <Popover.Trigger>
                <button
                    type="button"
                    className={`${styles.track} ${axis === 'columns' ? styles.columnTrack : styles.rowTrack}`}
                    style={axis === 'columns' ? { left: middle } : { top: middle }}
                    aria-label={`${one} ${index + 1} size: ${trackLabel(track)}`}
                    title={trackLabel(track)}
                    disabled={isDisabled}
                    onClick={() => setIsOpen(!isOpen)}
                >
                    {trackLabel(track)}
                </button>
            </Popover.Trigger>
            <Popover.Content aria-label={`${one} ${index + 1} size`}>
                <Flex flexDirection="column" gap="spacingS" padding="spacingM" className={styles.trackForm}>
                    <FormControl id={`${id}-kind`} marginBottom="none">
                        <FormControl.Label>
                            {one} {index + 1} is
                        </FormControl.Label>
                        <Select
                            id={`${id}-kind`}
                            size="small"
                            value={parts.kind}
                            onChange={(event) => {
                                setDrafts({});
                                onChange(TRACK_OF_KIND[event.target.value as TTrackKind]);
                            }}
                        >
                            {KINDS.map(({ kind, label }) => (
                                <Select.Option key={kind} value={kind}>
                                    {label}
                                </Select.Option>
                            ))}
                        </Select>
                    </FormControl>

                    {parts.kind === 'content' && (
                        <FormControl id={`${id}-keyword`} marginBottom="none">
                            <FormControl.Label>Which is</FormControl.Label>
                            <Select
                                id={`${id}-keyword`}
                                size="small"
                                value={parts.keyword}
                                onChange={(event) => onChange(event.target.value)}
                            >
                                {CONTENT.map(({ keyword, label }) => (
                                    <Select.Option key={keyword} value={keyword}>
                                        {label}
                                    </Select.Option>
                                ))}
                            </Select>
                        </FormControl>
                    )}

                    {BOXES[parts.kind].map(({ part, label, help }) => (
                        <FormControl key={part} id={`${id}-${part}`} marginBottom="none" isInvalid={part in drafts}>
                            <FormControl.Label>{label}</FormControl.Label>
                            <TextInput
                                id={`${id}-${part}`}
                                size="small"
                                value={texts[part] ?? ''}
                                onChange={(event) => type(part, event.target.value)}
                            />
                            {part in drafts ? (
                                <FormControl.ValidationMessage role="alert">{help}</FormControl.ValidationMessage>
                            ) : (
                                <FormControl.HelpText>{help}</FormControl.HelpText>
                            )}
                        </FormControl>
                    ))}
                </Flex>
            </Popover.Content>
        </Popover>
    );
}
