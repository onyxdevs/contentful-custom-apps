import type { TextInputProps } from '@contentful/f36-components';
import type { ReactElement, ReactNode } from 'react';

import type {
    IGridPlace,
    IGridRepeat,
    IGridStand,
    IGridTracks,
    TGridAlign,
    TGridFlow,
    TGridLines,
    TGridTrack,
} from '@custom-apps/types';

import type { IBounds, TAxis, TColumnsMode, TGridSetting, TPileEnd } from '../layout/edits.types';

export interface IPanelProps {
    /** The panel's name for a screen reader. */
    label: string;
    title: string;
    /** The small line under the title. */
    note: string;
    /** Buttons on the title's line. */
    actions?: ReactNode;
    children: ReactNode;
}

export interface ISettingProps {
    id: string;
    name: string;
    isInvalid?: boolean;
    /** Why what was typed is not taken. */
    why?: string;
    /** What the setting does, under its controls. */
    help?: string;
    children: ReactNode;
}

export interface IChoiceProps<TOption extends string> {
    /** The group's name for a screen reader. */
    label: string;
    /** With an icon, the name is its tooltip. */
    options: readonly { option: TOption; name: string; icon?: ReactElement }[];
    value: TOption;
    isDisabled: boolean;
    onChange: (option: TOption) => void;
}

export interface ILinesFieldProps {
    label: 'Column' | 'Row';
    lines: TGridLines;
    last: number;
    isDisabled: boolean;
    /** Why the two numbers are not a place yet. `undefined` when they are. */
    onDraft: (why: string | undefined) => void;
    onChange: (lines: TGridLines) => void;
}

export interface IDraftInputProps<TValue> extends Omit<
    TextInputProps,
    'id' | 'value' | 'size' | 'isInvalid' | 'onChange' | 'onBlur'
> {
    /** The stored value, as the box shows it. */
    text: string;
    /** What is in the box while it reads as no value. */
    draft: string | undefined;
    id: string;
    /** Why a text is not taken, for a screen reader that comes back to the flagged box. */
    why: string;
    /** `undefined` when the text is no value yet. */
    parse: (text: string) => TValue | undefined;
    /** `undefined` drops the draft. */
    onDraft: (text: string | undefined) => void;
    onValue: (value: TValue) => void;
}

export interface IWhyProps {
    children: ReactNode;
}

export interface IAlignFieldProps {
    /** `Stands` for one item, `Items stand` for the grid's own word. */
    label: string;
    /** `its place`, or `their place`. */
    where: string;
    /** Where it stands now, each way: its own word, or the one it follows. */
    stands: Required<IGridStand>;
    help?: string;
    isDisabled: boolean;
    onChange: (key: keyof IGridStand, align: TGridAlign) => void;
}

export interface ISpanFieldProps {
    span: Readonly<Record<TAxis, number>>;
    isDisabled: boolean;
    onChange: (axis: TAxis, count: number) => void;
}

export interface ILayerFieldProps {
    layer: number;
    /** What it lies on or under, in words. */
    text: string;
    isDisabled: boolean;
    /** Whether each end of the pile is still to reach. */
    canRaise: Readonly<Record<TPileEnd, boolean>>;
    onChange: (layer: number) => void;
    onRaise: (to: TPileEnd) => void;
}

export interface IItemStripProps {
    name: string;
    /** The small line under the name. */
    kind: string;
    /** Absent for an entry inside a group, which has no place of its own. */
    place?: IGridPlace;
    /** Changes when `place` is another item's or another screen's, so half-typed lines are dropped. */
    placeKey: string;
    bounds: IBounds;
    /** Where it stands in its place. Absent for an entry inside a group, which fills its row there. */
    stands?: Required<IGridStand>;
    /** How many columns and rows it covers where the grid places it. Absent where it has a place, or is in a group. */
    span?: Readonly<Record<TAxis, number>>;
    /** `Layer` for an item on the page, `Order` for an entry in a group. */
    standing: { label: string; text: string };
    /** The layer it lies on. Absent for an entry inside a group, which has none. */
    layer?: number;
    canRaise: Readonly<Record<TPileEnd, boolean>>;
    /** A line that says why something is not offered here. */
    hint?: string;
    canGoBack: boolean;
    canGoForward: boolean;
    /** What dropping the item's own place on this screen leads to. Absent when it has none. */
    dropLabel?: string;
    /** Absent when the selected thing cannot be opened: a group, or an entry the source cannot edit. */
    onEdit?: () => void;
    isDisabled: boolean;
    onPlace: (place: IGridPlace) => void;
    onAlign: (key: keyof IGridStand, align: TGridAlign) => void;
    onSpan: (axis: TAxis, count: number) => void;
    onLayer: (layer: number) => void;
    onRaise: (to: TPileEnd) => void;
    onDropPlace: () => void;
    onOrder: (step: 1 | -1) => void;
    onRemove: () => void;
}

export interface IGridStripProps {
    /** The screen size these settings are for, as the toolbar names it. */
    screen: string;
    columns: readonly TGridTrack[];
    rows: readonly TGridTrack[];
    /** As they apply on this screen: absent when no screen up to it sets one. */
    columnGap?: string;
    rowGap?: string;
    /** Where items stand unless they say otherwise. */
    stands: Required<IGridStand>;
    /** Set when the columns are as many as fit, and not a list. */
    repeat?: IGridRepeat;
    /** How items without a place fill the grid. */
    flow: TGridFlow;
    canRemoveRow: boolean;
    isDisabled: boolean;
    /** `undefined` drops this screen's own word, so that it inherits again. */
    onSetting: <TKey extends TGridSetting>(key: TKey, setting: IGridTracks[TKey] | undefined) => void;
    onAlign: (key: keyof IGridStand, align: TGridAlign) => void;
    onFlow: (flow: TGridFlow) => void;
    onMode: (mode: TColumnsMode) => void;
    onRepeat: (repeat: IGridRepeat) => void;
    onTrack: (axis: TAxis, index: number, track: TGridTrack) => void;
    onAdd: (axis: TAxis) => void;
    onRemove: (axis: TAxis) => void;
}
