# The grid system

The three grid apps describe a responsive layout as content. They assume the familiar 12-column, mobile-first grid: a **grid** holds **rows**, a row holds **columns**, and a column holds the actual content.

```
Grid
└─ Row[]
   └─ Column[]
      └─ your components (text, image, …)
```

How you model grid, row and column as content types is up to you. A typical setup gives rows and columns JSON object fields and assigns an app to each:

| Content type | Field        | App                        |
| ------------ | ------------ | -------------------------- |
| Row          | `alignment`  | Grid Alignment             |
| Row          | `spacing`    | Grid Spacing               |
| Column       | `responsive` | Grid Column Responsiveness |
| Column       | `alignment`  | Grid Alignment             |
| Column       | `spacing`    | Grid Spacing               |

## Breakpoints

Six breakpoints, based on minimum viewport width:

| Name  | Applies from | Typical device    |
| ----- | ------------ | ----------------- |
| `xs`  | 0 (the base) | Phones            |
| `sm`  | 576px        | Landscape phones  |
| `md`  | 768px        | Tablets           |
| `lg`  | 992px        | Landscape tablets |
| `xl`  | 1200px       | Laptops           |
| `xxl` | 1400px       | Desktops          |

## How values are stored

Every grid value has the same outline: an object keyed by breakpoint, holding only what the editor chose.

```json
{
    "xs": { "span": 12 },
    "md": { "span": 6, "offset": 3 }
}
```

Read it mobile-first: a value applies from its breakpoint upwards until a larger breakpoint overrides that same property. Above, the column is full width on phones, and half width, centered, from tablets up. Breakpoints and properties that were left on "Inherit" are simply absent. An editor in which nothing was chosen stores nothing: the field is empty.

The exact properties of each app are documented in its README, and typed in [`packages/types`](../packages/types/src/index.ts).

## Turning values into CSS

Because a missing value means "inherit from the smaller breakpoint", plain `min-width` media queries reproduce the behaviour with no extra logic: emit only the declarations that are present, smallest breakpoint first.

```ts
import { BREAKPOINTS, BREAKPOINT_MIN_WIDTHS, type TResponsive } from '@custom-apps/types';

/** Builds CSS for one element from a responsive value. */
function toCss<TValue>(
    selector: string,
    value: TResponsive<TValue> | undefined,
    declarations: (properties: TValue) => string[],
): string {
    return BREAKPOINTS.flatMap((breakpoint) => {
        const properties = value?.[breakpoint];
        const rules = properties ? declarations(properties) : [];

        if (rules.length === 0) return [];

        const block = `${selector} { ${rules.join(' ')} }`;

        return breakpoint === 'xs'
            ? [block]
            : [`@media (min-width: ${BREAKPOINT_MIN_WIDTHS[breakpoint]}px) { ${block} }`];
    }).join('\n');
}
```

For example, for a column:

```ts
toCss('.col-42', entry.fields.responsive, ({ span, offset, order, hide }) => [
    ...(span === 'auto'
        ? ['flex: 0 0 auto; width: auto;']
        : span
          ? [`flex: 0 0 auto; width: ${(span / 12) * 100}%;`]
          : []),
    ...(offset !== undefined ? [`margin-left: ${(offset / 12) * 100}%;`] : []),
    ...(order !== undefined ? [`order: ${order};`] : []),
    ...(hide !== undefined ? [`display: ${hide ? 'none' : 'block'};`] : []),
]);
```

Utility-class frameworks work just as well: map `{ md: { span: 6 } }` to `col-md-6`, `{ xl: { hide: true } }` to `d-xl-none`, and so on.

A column with no `span` at any breakpoint should be treated as full width (12).

## Naming entries

Deeply nested layouts are easier to navigate when entry titles spell out where they sit:

```
Footer – Grid
Footer – Grid – Row [Info & Navigation]
Footer – Grid – Row [Info & Navigation] – Column [Navigation]
```

## Page layout: a CSS grid in one field

The [`page-layout`](../apps/page-layout) app needs none of the above. It does not use 12 columns or row and column entries: one field on the page holds the grid and says where each entry stands.

The front end gets the entries with the page through a second field, a list of references the app keeps in step: see [the app's README](../apps/page-layout/README.md#set-up-the-content-type).

```json
{
    "grid": { "xs": { "columns": [1] }, "md": { "columns": [3, 2] } },
    "items": [
        { "entry": "text-hero", "at": { "md": { "column": [1, 2], "row": [1, 2] } } },
        { "entry": "image-hero", "at": { "md": { "column": [2, 3], "row": [1, 2] } } }
    ]
}
```

It follows the same breakpoints and the same sparse, mobile-first rule. `columns`, `rows`, `columnGap`, `rowGap`, `justifyItems`, `alignItems` and `flow` inherit separately, and so do an item's own `justify`, `align`, `layer`, `spanColumns` and `spanRows` (`self`); a place (`at`) is inherited whole. `[1, 3]` means from grid line 1 to grid line 3. `columns` can also be `{ "repeat": "auto-fit", "min": "240px" }` in place of a list: as many columns as fit, each at least that wide. `toCss` writes it as `repeat(auto-fit, minmax(min(240px, 100%), 1fr))`, where `min(…, 100%)` lets a column be narrower than its least on a screen that is narrower still. `"auto-fill"` in place of `"auto-fit"` keeps the columns that hold nothing, which shows only when there are too few items to fill one row. At a screen size where columns repeat no place counts: `toCss` writes none there, takes back the ones a smaller screen wrote (`grid-column: auto`, or the item's span), and writes them again on a larger screen that lists its columns. A column or row is a number when it is a share of the space left (`3` is `3fr`) and a string when it is any other size (`"auto"`, `"300px"`, `"minmax(200px, 1fr)"`), which goes into the CSS as it is.

[`toCss`](../apps/page-layout/src/layout/toCss.ts) turns a value into plain CSS. It and the few files of `src/layout/` it imports depend only on the types, and on neither React nor Contentful, so a front end can take that folder as it is.

```ts
toCss('#page', entry.fields.layout);
```

```css
#page {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
}
@media (min-width: 768px) {
    #page {
        grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
    }
    #page > :nth-child(1) {
        grid-column: 1 / 2;
        grid-row: 1 / 2;
    }
    #page > :nth-child(2) {
        grid-column: 2 / 3;
        grid-row: 1 / 2;
    }
}
```

It also writes where items stand in their place: `justify-items` and `align-items` for the grid, `justify-self` and `align-self` for an item that says otherwise. Where nothing is stored nothing is written, and the item fills its place. An item's `layer` is written as `z-index`. A page that has one also gets `isolation: isolate`, so that its layers are among its own items (none goes under the page's background or over a menu beside it), and `z-index: 0` for every item, so that an item without a layer is on 0 as the editor shows it, and not under one that says 0.

What the front end does itself:

- **Render one element per item, in the order of the list,** as the children of that element: the rules address items by position. Keep the element of an entry that cannot be shown, or the ones after it shift.
- **Render a group** (an item with `items`) as one element holding its entries.
- **Choose the spacing inside an item.** `toCss` writes the `column-gap` and `row-gap` an editor chose (`"columnGap": "24px"` beside `columns`), and no margin or padding.

Items that share a grid cell overlap: the higher `layer` lies on top, and of one layer the later item. An item without a place takes the next free cell, row after row unless `flow` says column after column (`grid-auto-flow`, which `toCss` writes), and covers more than one where it has a `spanColumns` or `spanRows` (`grid-column: span 2`), so three features in three columns store no place at all. A span wider than the grid makes CSS grid add columns to hold it, so an item that covers two columns needs `spanColumns: 1` on a phone of one column; a span is a whole number from 1 to 24, a layer one from -99 to 99, and `flow` with `dense` lets a later item fill a hole an earlier one left, so that what is seen no longer follows the order of the list. Grid lines follow the writing direction, so in a right-to-left page line 1 is on the right.

What it leaves out of CSS grid: named lines and areas, subgrid, a grid inside an item, `justify-content` and `align-content`, `baseline`, `fit-content()`, repeated rows, and `grid-auto-rows` and `grid-auto-columns` (rows that are not listed are as tall as their content). A value that says any of them is not a layout to the editor, which leaves it alone.
