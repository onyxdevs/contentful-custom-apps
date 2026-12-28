/** What is said about the page's grid, and about the selected item: rows of a name and its controls. */
import {
    Box,
    Button,
    ButtonGroup,
    Checkbox,
    Flex,
    FormControl,
    HelpText,
    IconButton,
    Text,
    TextInput,
    ToggleButton,
    Tooltip,
} from '@contentful/f36-components';
import {
    AlignBottomIcon,
    AlignCenterHorizontalIcon,
    AlignLeftIcon,
    AlignRightIcon,
    ArrowLineDownIcon,
    ArrowLineUpIcon,
    ArrowRightIcon,
    MinusIcon,
    PlusIcon,
} from '@contentful/f36-icons';
import { useId, useState, type ReactElement } from 'react';

import { useInvalidDrafts } from '@custom-apps/shared';
import { LAYER_LIMIT, SPAN_LIMIT, type TGridFlow, type TGridAlign, type TGridLines } from '@custom-apps/types';

import { lastLine } from '../layout/edits';
import type { TAxis, TGap } from '../layout/edits.types';
import { isLeastWidth, isLength } from '../layout/length';
import { isLayer, isSpan, parseWhole } from '../layout/self';
import { parseTrack } from '../layout/track';
import styles from '../LayoutEditor.module.css';
import { AlignCenterVerticalIcon, AlignTopIcon, ArrowsOutLineHorizontalIcon, ArrowsOutLineVerticalIcon } from './icons';
import type {
    IAlignFieldProps,
    IChoiceProps,
    IDraftInputProps,
    IGridStripProps,
    IItemStripProps,
    ILayerFieldProps,
    ILinesFieldProps,
    IPanelProps,
    ISettingProps,
    ISpanFieldProps,
    IWhyProps,
} from './Strip.types';

const AXES: readonly { axis: TAxis; one: string; many: string }[] = [
    { axis: 'columns', one: 'column', many: 'Columns' },
    { axis: 'rows', one: 'row', many: 'Rows' },
];

/** A panel: what it is about and what can be done with it on one line, then its settings. */
function Panel({ label, title, note, actions, children }: IPanelProps): ReactElement {
    return (
        <Flex as="section" aria-label={label} className={styles.strip} flexDirection="column" gap="spacingS">
            <Flex flexWrap="wrap" alignItems="center" justifyContent="space-between" gap="spacingXs">
                <Flex flexDirection="column">
                    <Text fontWeight="fontWeightDemiBold" fontColor="gray900">
                        {title}
                    </Text>
                    <Text fontSize="fontSizeS" fontColor="gray600">
                        {note}
                    </Text>
                </Flex>
                {actions && (
                    <Flex flexWrap="wrap" gap="spacingXs">
                        {actions}
                    </Flex>
                )}
            </Flex>
            <div className={styles.settings}>{children}</div>
        </Flex>
    );
}

/** One setting: its name on the left, always in the same column, and its controls on the right. */
function Setting({ id, name, isInvalid, help, why, children }: ISettingProps): ReactElement {
    return (
        <FormControl id={id} marginBottom="none" isInvalid={isInvalid} className={styles.setting}>
            <Text as="div" className={styles.settingName} fontColor="gray700" fontWeight="fontWeightMedium">
                {name}
            </Text>
            <Flex flexDirection="column" gap="spacing2Xs">
                {children}
                {why !== undefined && <Why>{why}</Why>}
                {help !== undefined && <HelpText marginTop="none">{help}</HelpText>}
            </Flex>
        </FormControl>
    );
}

/** Controls of one setting side by side, each as tall as an input so that they line up. */
function Line({ children }: IWhyProps): ReactElement {
    return (
        <Flex className={styles.value} flexWrap="wrap" gap="spacingXs" alignItems="center">
            {children}
        </Flex>
    );
}

/** A word in front of a control, or between two. */
function Word({ children }: IWhyProps): ReactElement {
    return (
        <Text fontSize="fontSizeS" fontColor="gray600">
            {children}
        </Text>
    );
}

/** A few options, all in sight: one click, and none hidden in a menu. An icon alone is named by a tooltip. */
function Choice<TOption extends string>(props: IChoiceProps<TOption>): ReactElement {
    const { label, options, value, isDisabled, onChange } = props;

    return (
        <Box role="group" aria-label={label}>
            <ButtonGroup>
                {options.map(({ option, name, icon }) => {
                    const button = (
                        <ToggleButton
                            key={option}
                            size="small"
                            icon={icon}
                            aria-label={icon ? name : undefined}
                            isActive={option === value}
                            isDisabled={isDisabled}
                            onToggle={() => {
                                if (option !== value) onChange(option);
                            }}
                        >
                            {icon ? undefined : name}
                        </ToggleButton>
                    );

                    return icon ? (
                        <Tooltip key={option} content={name} placement="top">
                            {button}
                        </Tooltip>
                    ) : (
                        button
                    );
                })}
            </ButtonGroup>
        </Box>
    );
}

/** «2 → 3», both numbers editable. A pair that is not a place yet is kept here, not stored. */
function LinesField({ label, lines, last, isDisabled, onDraft, onChange }: ILinesFieldProps): ReactElement {
    const [draft, setDraft] = useState<readonly [string?, string?]>([]);
    const id = useId();

    const keep = (texts: readonly [string?, string?]): void => {
        setDraft(texts);
        onDraft(texts.length > 0 ? `From 1 to ${last}, start before end.` : undefined);
    };

    const change = (end: 0 | 1, text: string): void => {
        const texts: [string?, string?] = [draft[0], draft[1]];

        texts[end] = text;

        const next: TGridLines = [Number(texts[0] ?? lines[0]), Number(texts[1] ?? lines[1])];
        const isValid = next.every(Number.isInteger) && next[0] >= 1 && next[0] < next[1] && next[1] <= last;

        keep(isValid ? [] : texts);

        if (isValid) onChange(next);
    };

    const input = (end: 0 | 1): ReactElement => (
        <TextInput
            id={`${id}-${end}`}
            type="number"
            size="small"
            className={styles.number}
            aria-label={`${label} ${end === 0 ? 'start' : 'end'} line`}
            isInvalid={draft.length > 0}
            isDisabled={isDisabled}
            min={1}
            max={last}
            value={draft[end] ?? String(lines[end])}
            onChange={(event) => change(end, event.target.value)}
            onBlur={(event) => {
                // Leaving both boxes gives up on what was not a place
                if (!event.currentTarget.parentElement?.contains(event.relatedTarget)) keep([]);
            }}
        />
    );

    return (
        <Flex alignItems="center" gap="spacing2Xs">
            <Word>{label}</Word>
            {input(0)}
            <ArrowRightIcon aria-hidden size="tiny" />
            {input(1)}
        </Flex>
    );
}

/** Each way an item can stand in its place: the word an editor reads, and the picture of it. */
const WAYS = [
    {
        key: 'justify',
        way: 'across',
        word: 'Across',
        options: [
            { option: 'stretch', name: 'Fills the width', icon: <ArrowsOutLineHorizontalIcon /> },
            { option: 'start', name: 'At the start', icon: <AlignLeftIcon /> },
            { option: 'center', name: 'In the middle', icon: <AlignCenterHorizontalIcon /> },
            { option: 'end', name: 'At the end', icon: <AlignRightIcon /> },
        ],
    },
    {
        key: 'align',
        way: 'down',
        word: 'Down',
        options: [
            { option: 'stretch', name: 'Fills the height', icon: <ArrowsOutLineVerticalIcon /> },
            { option: 'start', name: 'At the top', icon: <AlignTopIcon /> },
            { option: 'center', name: 'In the middle', icon: <AlignCenterVerticalIcon /> },
            { option: 'end', name: 'At the bottom', icon: <AlignBottomIcon /> },
        ],
    },
] as const;

/** Where something stands in its place, across and down. */
function AlignField({ label, where, stands, help, isDisabled, onChange }: IAlignFieldProps): ReactElement {
    const id = useId();

    return (
        <Setting id={id} name="Alignment" help={help}>
            <Line>
                {WAYS.map(({ key, way, word, options }) => (
                    <Flex key={key} alignItems="center" gap="spacingXs" marginRight="spacingS">
                        <Word>{word}</Word>
                        <Choice<TGridAlign>
                            label={`${label} ${way} ${where}`}
                            options={options}
                            value={stands[key]}
                            isDisabled={isDisabled}
                            onChange={(align) => onChange(key, align)}
                        />
                    </Flex>
                ))}
            </Line>
        </Setting>
    );
}

/**
 * A box whose text is stored only once it reads as a value. Until then the text is the draft its owner
 * keeps, and the box is flagged. Leaving the box gives the draft up.
 *
 * Forma names what describes a flagged box after the box, `<its id>-validation`, whatever it is told. The
 * message a reader sees is one for several boxes, so each flagged box gets `why` again under that name,
 * for a screen reader that comes back to it.
 */
function DraftInput<TValue>(props: IDraftInputProps<TValue>): ReactElement {
    const { id, text, draft, why, parse, onDraft, onValue, ...input } = props;

    return (
        <>
            <TextInput
                {...input}
                id={id}
                size="small"
                isInvalid={draft !== undefined}
                value={draft ?? text}
                onChange={(event) => {
                    const value = parse(event.target.value);

                    onDraft(value === undefined ? event.target.value : undefined);

                    if (value !== undefined) onValue(value);
                }}
                onBlur={() => onDraft(undefined)}
            />
            {draft !== undefined && (
                <span id={`${id}-validation`} className={styles.unseen}>
                    {why}
                </span>
            )}
        </>
    );
}

/** Why a text is not taken, said once aloud. */
function Why({ children }: IWhyProps): ReactElement {
    return <FormControl.ValidationMessage role="alert">{children}</FormControl.ValidationMessage>;
}

const WHY = {
    span: `A whole number from 1 to ${SPAN_LIMIT}.`,
    layer: `A whole number from -${LAYER_LIMIT} to ${LAYER_LIMIT}.`,
    size: 'A share like 2, or a size like auto, 300px or minmax(200px, 1fr).',
    leastWidth: 'A length above 0, like 240px or 16rem.',
    gap: 'A length, like 16px or 1.5rem.',
} as const;

/** How much an item covers where the grid places it. */
function SpanField({ span, isDisabled, onChange }: ISpanFieldProps): ReactElement {
    const { drafts, setDraft, hasDrafts } = useInvalidDrafts<TAxis>();
    const id = useId();

    return (
        <Setting
            id={id}
            name="Size"
            isInvalid={hasDrafts}
            why={hasDrafts ? WHY.span : undefined}
            help="How much it takes wherever the grid places it."
        >
            <Line>
                {AXES.map(({ axis, many }) => (
                    <Flex key={axis} alignItems="center" gap="spacing2Xs">
                        <DraftInput
                            id={`${id}-${axis}`}
                            type="number"
                            className={styles.number}
                            aria-label={`${many} it covers`}
                            isDisabled={isDisabled}
                            min={1}
                            max={SPAN_LIMIT}
                            text={String(span[axis])}
                            draft={drafts[axis]}
                            why={WHY.span}
                            parse={(text) => parseWhole(text, isSpan)}
                            onDraft={(text) => setDraft(axis, text)}
                            onValue={(count) => onChange(axis, count)}
                        />
                        <Word>{many.toLowerCase()}</Word>
                    </Flex>
                ))}
            </Line>
        </Setting>
    );
}

const PILE_ENDS = [
    { to: 'front', label: 'Bring to front', icon: <ArrowLineUpIcon /> },
    { to: 'back', label: 'Send to back', icon: <ArrowLineDownIcon /> },
] as const;

/** The layer as a number, the two ends of the pile, and what the item lies on. */
function LayerField({ layer, text, canRaise, isDisabled, onChange, onRaise }: ILayerFieldProps): ReactElement {
    const [draft, setDraft] = useState<string>();
    const id = useId();

    return (
        <Setting id={id} name="Layer" isInvalid={draft !== undefined} why={draft === undefined ? undefined : WHY.layer}>
            <Line>
                <DraftInput
                    id={`${id}-layer`}
                    type="number"
                    className={styles.number}
                    aria-label="Layer"
                    isDisabled={isDisabled}
                    min={-LAYER_LIMIT}
                    max={LAYER_LIMIT}
                    text={String(layer)}
                    draft={draft}
                    why={WHY.layer}
                    parse={(typed) => parseWhole(typed, isLayer)}
                    onDraft={setDraft}
                    onValue={onChange}
                />
                {PILE_ENDS.map(({ to, label, icon }) => (
                    <IconButton
                        key={to}
                        size="small"
                        variant="secondary"
                        aria-label={label}
                        icon={icon}
                        withTooltip
                        tooltipProps={{ content: label }}
                        isDisabled={isDisabled || !canRaise[to]}
                        onClick={() => onRaise(to)}
                    />
                ))}
                <Word>{text}</Word>
            </Line>
        </Setting>
    );
}

export function ItemStrip(props: IItemStripProps): ReactElement {
    const { name, kind, place, placeKey, bounds, stands, standing, canGoBack, canGoForward, dropLabel } = props;
    const { span, layer, canRaise, hint, isDisabled, onEdit, onPlace, onAlign, onSpan, onLayer, onRaise } = props;
    const { onDropPlace, onOrder, onRemove } = props;
    // Why a pair of lines is not a place, per axis
    const { drafts: whys, setDraft: setWhy } = useInvalidDrafts<'Columns' | 'Rows'>();
    const id = useId();
    const why = whys.Columns ?? whys.Rows;

    return (
        <Panel
            label="Selected item"
            title={name}
            note={kind}
            actions={
                <>
                    {onEdit && (
                        <Button size="small" onClick={onEdit}>
                            Edit
                        </Button>
                    )}
                    <Button size="small" isDisabled={isDisabled || !canGoBack} onClick={() => onOrder(-1)}>
                        Move earlier
                    </Button>
                    <Button size="small" isDisabled={isDisabled || !canGoForward} onClick={() => onOrder(1)}>
                        Move later
                    </Button>
                    <Button size="small" isDisabled={isDisabled} onClick={onRemove}>
                        Remove
                    </Button>
                </>
            }
        >
            {place && (
                <Setting id={id} name="Position" isInvalid={why !== undefined} why={why}>
                    <Line>
                        <LinesField
                            key={`column ${placeKey}`}
                            label="Column"
                            lines={place.column}
                            last={lastLine(bounds, 'columns', place.column)}
                            isDisabled={isDisabled}
                            onDraft={(text) => setWhy('Columns', text)}
                            onChange={(column) => onPlace({ ...place, column })}
                        />
                        <LinesField
                            key={`row ${placeKey}`}
                            label="Row"
                            lines={place.row}
                            last={lastLine(bounds, 'rows', place.row)}
                            isDisabled={isDisabled}
                            onDraft={(text) => setWhy('Rows', text)}
                            onChange={(row) => onPlace({ ...place, row })}
                        />
                        {dropLabel && (
                            <Button size="small" variant="transparent" isDisabled={isDisabled} onClick={onDropPlace}>
                                {dropLabel}
                            </Button>
                        )}
                    </Line>
                </Setting>
            )}

            {span && <SpanField key={`span ${placeKey}`} span={span} isDisabled={isDisabled} onChange={onSpan} />}

            {stands && (
                <AlignField
                    label="Stands"
                    where="its place"
                    stands={stands}
                    isDisabled={isDisabled}
                    onChange={onAlign}
                />
            )}

            {layer === undefined ? (
                <Setting id={`${id}-order`} name={standing.label}>
                    <Line>
                        <Text fontColor="gray900">{standing.text}</Text>
                    </Line>
                </Setting>
            ) : (
                <LayerField
                    key={`layer ${placeKey}`}
                    layer={layer}
                    text={standing.text}
                    canRaise={canRaise}
                    isDisabled={isDisabled}
                    onChange={onLayer}
                    onRaise={onRaise}
                />
            )}

            {hint && <HelpText marginTop="none">{hint}</HelpText>}
        </Panel>
    );
}

const GAPS: readonly { gap: TGap; between: string }[] = [
    { gap: 'columnGap', between: 'columns' },
    { gap: 'rowGap', between: 'rows' },
];

/** What was typed as a gap: a length, or nothing at all, which takes the screen's own gap back. */
const parseGap = (text: string): string | undefined =>
    text.trim() === '' || isLength(text.trim()) ? text.trim() : undefined;

const parseLeastWidth = (text: string): string | undefined => (isLeastWidth(text.trim()) ? text.trim() : undefined);

const MODES = [
    { option: 'list', name: 'Custom' },
    { option: 'repeat', name: 'Auto-fit' },
] as const;

const FLOWS = [
    { option: 'row', name: 'By rows' },
    { option: 'column', name: 'By columns' },
] as const;

export function GridStrip(props: IGridStripProps): ReactElement {
    const { screen, stands, flow, repeat, canRemoveRow, isDisabled } = props;
    const { onSetting, onAlign, onFlow, onMode, onRepeat, onTrack, onAdd, onRemove } = props;
    const [along, isDense] = [flow.startsWith('column') ? 'column' : 'row', flow.endsWith('dense')] as const;
    const flowOf = (way: string, dense: boolean): TGridFlow => `${way}${dense ? ' dense' : ''}` as TGridFlow;
    // Text that is not a size yet ("", "0.", "30" on the way to "300px"), or not a length yet ("16")
    const { drafts, setDraft } = useInvalidDrafts<`${TAxis}.${number}` | TGap | 'min'>();
    const id = useId();
    const hasGapDraft = GAPS.some(({ gap }) => drafts[gap] !== undefined);

    return (
        <Panel
            label="Page grid"
            title="Grid settings"
            note={`On ${screen.toLowerCase()} screens. Larger screens follow until they say otherwise.`}
        >
            {AXES.map(({ axis, one, many }) => {
                const isRepeat = axis === 'columns' && repeat !== undefined;
                const hasSizeDraft = props[axis].some((_, index) => drafts[`${axis}.${index}`] !== undefined);
                const canRemove = axis === 'rows' ? canRemoveRow : props.columns.length > 1;

                return (
                    <Setting
                        key={axis}
                        id={`${id}-${axis}`}
                        name={many}
                        isInvalid={hasSizeDraft || (isRepeat && drafts.min !== undefined)}
                        why={
                            hasSizeDraft ? WHY.size : isRepeat && drafts.min !== undefined ? WHY.leastWidth : undefined
                        }
                        help={
                            isRepeat
                                ? 'As many equal columns as fit the screen, so the grid places every item. With empty columns kept, too few items to fill a row do not grow to fill it.'
                                : axis === 'columns'
                                  ? 'A number is a share of the free space. Or type a size: 300px, auto, minmax(200px, 1fr).'
                                  : undefined
                        }
                    >
                        {axis === 'columns' && (
                            <Line>
                                <Choice
                                    label="Columns are"
                                    options={MODES}
                                    value={repeat ? 'repeat' : 'list'}
                                    isDisabled={isDisabled}
                                    onChange={onMode}
                                />
                            </Line>
                        )}
                        <Line>
                            {props[axis].map((share, index) => {
                                const key = `${axis}.${index}` as const;

                                return (
                                    <Flex key={key} alignItems="center" gap="spacing2Xs">
                                        <Word>{index + 1}</Word>
                                        <DraftInput
                                            id={`${id}-${key}`}
                                            className={typeof share === 'number' ? styles.share : styles.size}
                                            aria-label={`Size of ${one} ${index + 1}`}
                                            isDisabled={isDisabled}
                                            text={String(share)}
                                            draft={drafts[key]}
                                            why={WHY.size}
                                            parse={parseTrack}
                                            onDraft={(text) => setDraft(key, text)}
                                            onValue={(track) => onTrack(axis, index, track)}
                                        />
                                    </Flex>
                                );
                            })}
                            {axis === 'rows' && props.rows.length === 0 && <Word>As tall as their content</Word>}
                            {repeat && isRepeat && (
                                <>
                                    <Word>Each at least</Word>
                                    <DraftInput
                                        id={`${id}-min`}
                                        className={styles.length}
                                        aria-label="Least width of a column"
                                        isDisabled={isDisabled}
                                        text={repeat.min}
                                        draft={drafts.min}
                                        why={WHY.leastWidth}
                                        parse={parseLeastWidth}
                                        onDraft={(text) => setDraft('min', text)}
                                        onValue={(min) => onRepeat({ ...repeat, min })}
                                    />
                                    <Checkbox
                                        id={`${id}-fill`}
                                        isChecked={repeat.repeat === 'auto-fill'}
                                        isDisabled={isDisabled}
                                        onChange={(event) =>
                                            onRepeat({
                                                ...repeat,
                                                repeat: event.target.checked ? 'auto-fill' : 'auto-fit',
                                            })
                                        }
                                    >
                                        Keep empty columns
                                    </Checkbox>
                                </>
                            )}
                            {!isRepeat && (
                                <ButtonGroup variant="spaced" spacing="spacing2Xs">
                                    <IconButton
                                        size="small"
                                        variant="secondary"
                                        aria-label={`Remove ${one}`}
                                        icon={<MinusIcon />}
                                        withTooltip
                                        tooltipProps={{ content: `Remove the last ${one}` }}
                                        isDisabled={isDisabled || !canRemove}
                                        onClick={() => onRemove(axis)}
                                    />
                                    <IconButton
                                        size="small"
                                        variant="secondary"
                                        aria-label={`Add ${one}`}
                                        icon={<PlusIcon />}
                                        withTooltip
                                        tooltipProps={{ content: `Add a ${one}` }}
                                        isDisabled={isDisabled}
                                        onClick={() => onAdd(axis)}
                                    />
                                </ButtonGroup>
                            )}
                        </Line>
                    </Setting>
                );
            })}

            <Setting
                id={`${id}-gap`}
                name="Spacing"
                isInvalid={hasGapDraft}
                why={hasGapDraft ? WHY.gap : undefined}
                help="The space between items, as a length: 24px, 1.5rem."
            >
                <Line>
                    {GAPS.map(({ gap, between }) => (
                        <Flex key={gap} alignItems="center" gap="spacingXs" marginRight="spacingS">
                            <Word>Between {between}</Word>
                            <DraftInput
                                id={`${id}-${gap}`}
                                className={styles.length}
                                aria-label={`Gap between ${between}`}
                                placeholder="0"
                                isDisabled={isDisabled}
                                text={props[gap] ?? ''}
                                draft={drafts[gap]}
                                why={WHY.gap}
                                parse={parseGap}
                                onDraft={(text) => setDraft(gap, text)}
                                onValue={(length) => onSetting(gap, length === '' ? undefined : length)}
                            />
                        </Flex>
                    ))}
                </Line>
            </Setting>

            <AlignField
                label="Items stand"
                where="their place"
                stands={stands}
                help="Where every item stands in its cell. One item can say otherwise."
                isDisabled={isDisabled}
                onChange={onAlign}
            />

            <Setting
                id={`${id}-flow`}
                name="Auto-placement"
                help="How items without a position fill the grid. Filling gaps lets a later item go back into a hole, so the order on screen is no longer the order of the list."
            >
                <Line>
                    <Choice
                        label="Items without a place fill"
                        options={FLOWS}
                        value={along}
                        isDisabled={isDisabled}
                        onChange={(way) => onFlow(flowOf(way, isDense))}
                    />
                    <Checkbox
                        id={`${id}-dense`}
                        isChecked={isDense}
                        isDisabled={isDisabled}
                        onChange={(event) => onFlow(flowOf(along, event.target.checked))}
                    >
                        Fill gaps
                    </Checkbox>
                </Line>
            </Setting>
        </Panel>
    );
}
