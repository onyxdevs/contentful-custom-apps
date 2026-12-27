# Grid Spacing

A Contentful field editor for the top, right, bottom and left spacing of a grid row or column, per screen size.

![The Grid Spacing editor next to the JSON it stores](../../docs/images/grid-spacing.png)

Assign it to a **JSON object** field. Installation steps are in the [root README](../../README.md#install-an-app-in-contentful).

## Stored value

Type: [`TSpacingValue`](../../packages/types/src/index.ts). Only filled-in sides are stored; everything else inherits from the nearest smaller breakpoint.

```json
{
    "xs": { "top": "16px", "right": "16px", "bottom": "16px", "left": "16px" },
    "lg": { "top": "3rem", "bottom": "3rem" }
}
```

Each side is a string a stylesheet accepts as it is:

- a number with a unit: `16px`, `1.5rem`, `-8px`, `5%`
- `0`
- `auto`

Supported units: `px`, `rem`, `em`, `%`, `vw`, `vh`, `vmin`, `vmax`, `dvh`, `dvw`, `svh`, `svw`, `lvh`, `lvw`, `ch`, `ex`, `cm`, `mm`, `in`, `pt`, `pc`, `Q`.

Whether the value is applied as padding or margin is the front end's decision. Use padding if you do not want `auto` or negative values to have an effect.

Text that is not valid yet, such as `16` while typing `16px`, is highlighted and **not saved**: the field keeps its last valid value.

## Develop

```bash
yarn workspace @custom-apps/grid-spacing dev    # http://localhost:3002
```

See [docs/grid-system.md](../../docs/grid-system.md) for breakpoints and how to turn the value into CSS.
