/**
 * Types and constants for the JSON values the field apps store in Contentful.
 *
 * Every responsive value is mobile-first and sparse: a breakpoint (or a property
 * inside it) that is absent inherits from the nearest smaller breakpoint that sets
 * it. An entirely empty editor stores nothing at all (the field stays empty).
 */

/** Breakpoint names, smallest first. `xs` has no minimum width: it is the base. */
export const BREAKPOINTS = ['xs', 'sm', 'md', 'lg', 'xl', 'xxl'] as const;

export type TBreakpoint = (typeof BREAKPOINTS)[number];

/** Minimum viewport width, in pixels, at which each breakpoint starts to apply. */
export const BREAKPOINT_MIN_WIDTHS: Readonly<Record<TBreakpoint, number>> = {
    xs: 0,
    sm: 576,
    md: 768,
    lg: 992,
    xl: 1200,
    xxl: 1400,
};

/** A value that can be set per breakpoint. Missing breakpoints inherit from smaller ones. */
export type TResponsive<TValue> = Partial<Record<TBreakpoint, TValue>>;

// --- Grid alignment ---------------------------------------------------------

/** CSS `flex-direction`. */
export type TFlexDirection = 'row' | 'row-reverse' | 'column' | 'column-reverse';

/** CSS `align-items`. */
export type TCrossAxisAlignment = 'start' | 'end' | 'center' | 'baseline' | 'stretch';

/** CSS `justify-content`. */
export type TMainAxisAlignment = 'start' | 'end' | 'center' | 'space-between' | 'space-around' | 'space-evenly';

/** CSS `text-align`. */
export type TTextAlignment = 'start' | 'end' | 'left' | 'right' | 'center' | 'justify';

export interface IAlignment {
    direction?: TFlexDirection;
    cross?: TCrossAxisAlignment;
    main?: TMainAxisAlignment;
    text?: TTextAlignment;
}

/** Stored by the `grid-alignment` app. */
export type TAlignmentValue = TResponsive<IAlignment>;

// --- Grid column responsiveness --------------------------------------------

/** Number of columns in a row. */
export const GRID_COLUMNS = 12;

export type TColumnSpan = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 'auto';

export type TColumnOffset = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

export interface IColumnResponsiveness {
    /** Columns the element spans (out of 12), or `auto` to size to its content. */
    span?: TColumnSpan;
    /** Empty columns before the element. `0` resets an offset set at a smaller breakpoint. */
    offset?: TColumnOffset;
    /** Visual order (CSS `order`). Any integer. */
    order?: number;
    /** `true` hides the element; `false` shows it again after a smaller breakpoint hid it. */
    hide?: boolean;
}

/** Stored by the `grid-column-responsiveness` app. */
export type TColumnResponsivenessValue = TResponsive<IColumnResponsiveness>;

// --- Grid spacing -----------------------------------------------------------

export const SPACING_SIDES = ['top', 'right', 'bottom', 'left'] as const;

export type TSpacingSide = (typeof SPACING_SIDES)[number];

/** Each side is a CSS length (`16px`, `1.5rem`, `5%`), `0`, or `auto`. */
export type TSpacing = Partial<Record<TSpacingSide, string>>;

/** Stored by the `grid-spacing` app. */
export type TSpacingValue = TResponsive<TSpacing>;

// --- Table ------------------------------------------------------------------

/** Stored by the `table` app. */
export interface ITableValue {
    /** Cell text, row by row. Always rectangular: every row has the same length. */
    rows: string[][];
    /** Render the first row as column headers. */
    headerRow: boolean;
    /** Render the first column as row headers. */
    headerColumn: boolean;
}
