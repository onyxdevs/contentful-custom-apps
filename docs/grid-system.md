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
