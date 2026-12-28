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

// --- Page layout ------------------------------------------------------------

/**
 * The size of one column or row. A number is a share of the space that is left: `3` is `3fr`. A string
 * is another size, as CSS writes it: `auto`, `min-content`, `max-content`, a length (`300px`), or
 * `minmax(200px, 1fr)`.
 */
export type TGridTrack = number | string;

export const GRID_REPEATS = ['auto-fit', 'auto-fill'] as const;

/**
 * As many columns as fit the width, each at least `min` wide and all equally wide: CSS
 * `repeat(auto-fit, minmax(min(240px, 100%), 1fr))`. How many there are is the screen's to say, so at a screen
 * size with such columns an item's place (`at`) says nothing: the grid places every item.
 */
export interface IGridRepeat {
    /** `auto-fit`: the columns that hold something share the whole width. `auto-fill`: room is kept for ones that hold nothing. */
    repeat: (typeof GRID_REPEATS)[number];
    /** The least a column is wide, as a CSS length above 0: `240px`, `16rem`. */
    min: string;
}

/** A CSS grid at one screen size: the page's own. Each property inherits by itself. */
export interface IGridTracks {
    /**
     * Column widths: `[3, 2]` is `3fr 2fr`, `["300px", 1]` a fixed column and the rest. Or, in place of
     * a list, as many columns as fit: see `IGridRepeat`.
     */
    columns?: TGridTrack[] | IGridRepeat;
    /** Row heights, likewise. Rows that are not listed are as tall as their content. */
    rows?: TGridTrack[];
    /** Space between columns, as a CSS length: `24px`, `1.5rem`, `2%`. Absent means none; `0` takes back an inherited one. */
    columnGap?: string;
    /** Space between rows, likewise. */
    rowGap?: string;
    /** Where items stand across their place unless they say otherwise: CSS `justify-items`. Absent means `stretch`. */
    justifyItems?: TGridAlign;
    /** Where they stand down it: CSS `align-items`. */
    alignItems?: TGridAlign;
    /** How items without a place fill the grid: CSS `grid-auto-flow`. Absent means `row`. */
    flow?: TGridFlow;
}

export const GRID_FLOWS = ['row', 'column', 'row dense', 'column dense'] as const;

/**
 * Items without a place fill row after row, or column after column. `dense` lets a later item go
 * back into a hole an earlier, larger one left, so what is seen no longer follows the list's order.
 */
export type TGridFlow = (typeof GRID_FLOWS)[number];

export const GRID_ALIGNS = ['start', 'center', 'end', 'stretch'] as const;

/** Where an item stands in the place it has, along one direction. `stretch` fills it. */
export type TGridAlign = (typeof GRID_ALIGNS)[number];

/** Where an item stands in its place, each way. */
export interface IGridStand {
    /** Across its place: CSS `justify-self`. Absent means what the grid says. */
    justify?: TGridAlign;
    /** Down its place: CSS `align-self`. */
    align?: TGridAlign;
}

/** The lowest and highest layer an item can be given. */
export const LAYER_LIMIT = 99;

/** The most columns or rows an item can be told to cover where the grid places it. */
export const SPAN_LIMIT = 24;

/** What an item says about itself at one screen size. Each property inherits by itself. */
export interface IGridSelf extends IGridStand {
    /**
     * Which item lies on top where two overlap: CSS `z-index`, a whole number from -99 to 99.
     * Absent means 0. Among items of one layer, the later one in the list lies on top.
     */
    layer?: number;
    /**
     * How many columns it covers where the grid places it: CSS `grid-column: span 2`. A whole number
     * from 1 to 24. Absent means 1. It says nothing where a place (`at`) holds, the item's own or an
     * inherited one, which says both. Where columns repeat no place holds, so it counts.
     */
    spanColumns?: number;
    /** How many rows it covers, likewise. */
    spanRows?: number;
}

/** Two CSS grid lines, counted from 1: `[1, 3]` covers the first two tracks. */
export type TGridLines = [start: number, end: number];

export interface IGridPlace {
    column: TGridLines;
    row: TGridLines;
}

/** An entry inside a group. It has no place of its own: the group has one. */
export interface IGroupEntry {
    /** Entry id. The same entry may appear more than once. */
    entry: string;
}

export interface ILayoutEntry extends IGroupEntry {
    /** Where it stands. Without a place, CSS grid puts it in the next free cell. */
    at?: TResponsive<IGridPlace>;
    /** What it says about itself: where it stands, its layer, and how much it covers. */
    self?: TResponsive<IGridSelf>;
}

/** A frame that keeps entries together. It exists only in the layout: it is not an entry. */
export interface ILayoutGroup {
    items: IGroupEntry[];
    at?: TResponsive<IGridPlace>;
    /** What it says about itself: where it stands, its layer, and how much it covers. */
    self?: TResponsive<IGridSelf>;
}

export type TLayoutItem = ILayoutEntry | ILayoutGroup;

/** Stored by the `page-layout` app. */
export interface ILayoutValue {
    grid?: TResponsive<IGridTracks>;
    /** In order. Where two overlap, the higher `layer` lies on top, and of one layer the later item. */
    items?: TLayoutItem[];
}
