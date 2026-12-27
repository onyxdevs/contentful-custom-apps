import type { IAlignment } from '@custom-apps/types';

type TOptions = {
    readonly [TKey in keyof IAlignment]-?: readonly { value: NonNullable<IAlignment[TKey]>; label: string }[];
};

/** The choices offered for each property. The stored value is the CSS keyword itself. */
export const ALIGNMENT_OPTIONS: TOptions = {
    // https://developer.mozilla.org/en-US/docs/Web/CSS/flex-direction
    direction: [
        { value: 'row', label: 'Row' },
        { value: 'row-reverse', label: 'Row (reversed)' },
        { value: 'column', label: 'Column' },
        { value: 'column-reverse', label: 'Column (reversed)' },
    ],
    // https://developer.mozilla.org/en-US/docs/Web/CSS/align-items
    cross: [
        { value: 'start', label: 'Start' },
        { value: 'center', label: 'Center' },
        { value: 'end', label: 'End' },
        { value: 'baseline', label: 'Baseline' },
        { value: 'stretch', label: 'Stretch' },
    ],
    // https://developer.mozilla.org/en-US/docs/Web/CSS/justify-content
    main: [
        { value: 'start', label: 'Start' },
        { value: 'center', label: 'Center' },
        { value: 'end', label: 'End' },
        { value: 'space-between', label: 'Space between' },
        { value: 'space-around', label: 'Space around' },
        { value: 'space-evenly', label: 'Space evenly' },
    ],
    // https://developer.mozilla.org/en-US/docs/Web/CSS/text-align
    text: [
        { value: 'start', label: 'Start' },
        { value: 'center', label: 'Center' },
        { value: 'end', label: 'End' },
        { value: 'left', label: 'Left' },
        { value: 'right', label: 'Right' },
        { value: 'justify', label: 'Justify' },
    ],
};
