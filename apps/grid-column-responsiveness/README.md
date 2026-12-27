# Grid Column Responsiveness

A Contentful field editor for a grid column's width, offset, order and visibility, per screen size, on a 12-column grid.

![The Grid Column Responsiveness editor next to the JSON it stores](../../docs/images/grid-column-responsiveness.png)

Assign it to a **JSON object** field. Installation steps are in the [root README](../../README.md#install-an-app-in-contentful).

## Stored value

Type: [`TColumnResponsivenessValue`](../../packages/types/src/index.ts). Only chosen values are stored; everything else inherits from the nearest smaller breakpoint.

```json
{
    "xs": { "span": 12 },
    "md": { "span": 6, "offset": 3 },
    "xl": { "span": 4, "offset": 0, "order": 2, "hide": false }
}
```

| Property | Meaning                          | Values                                                                    |
| -------- | -------------------------------- | ------------------------------------------------------------------------- |
| `span`   | Columns the element occupies     | `1`–`12`, or `"auto"` to fit its content                                  |
| `offset` | Empty columns before the element | `0`–`11`; `0` cancels an offset set at a smaller breakpoint               |
| `order`  | Visual order (CSS `order`)       | any whole number, negative included                                       |
| `hide`   | Whether the element is hidden    | `true` hides it; `false` shows it again after a smaller breakpoint hid it |

A column with no `span` at any breakpoint should be rendered full width.

To center a half-width column, give it a span of 6 and an offset of 3.

## Develop

```bash
yarn workspace @custom-apps/grid-column-responsiveness dev    # http://localhost:3001
```

See [docs/grid-system.md](../../docs/grid-system.md) for breakpoints and how to turn the value into CSS.
