# Grid Alignment

A Contentful field editor for aligning the content of a grid row or column, per screen size: flex direction, cross-axis alignment, main-axis alignment and text alignment.

![The Grid Alignment editor next to the JSON it stores](../../docs/images/grid-alignment.png)

Assign it to a **JSON object** field. Installation steps are in the [root README](../../README.md#install-an-app-in-contentful).

## Stored value

Type: [`TAlignmentValue`](../../packages/types/src/index.ts). Only chosen values are stored; everything else inherits from the nearest smaller breakpoint.

```json
{
    "xs": { "direction": "column", "text": "center" },
    "md": { "direction": "row", "cross": "center", "main": "space-between", "text": "start" }
}
```

| Property    | CSS property      | Values                                                                    |
| ----------- | ----------------- | ------------------------------------------------------------------------- |
| `direction` | `flex-direction`  | `row`, `row-reverse`, `column`, `column-reverse`                          |
| `cross`     | `align-items`     | `start`, `center`, `end`, `baseline`, `stretch`                           |
| `main`      | `justify-content` | `start`, `center`, `end`, `space-between`, `space-around`, `space-evenly` |
| `text`      | `text-align`      | `start`, `center`, `end`, `left`, `right`, `justify`                      |

The stored strings are the CSS keywords themselves, so they can be written straight into a stylesheet. With the direction `row` the main axis is horizontal and the cross axis vertical; with `column` they swap.

## Develop

```bash
yarn workspace @custom-apps/grid-alignment dev    # http://localhost:3003
```

See [docs/grid-system.md](../../docs/grid-system.md) for breakpoints and how to turn the value into CSS.
