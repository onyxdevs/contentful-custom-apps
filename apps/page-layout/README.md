# Page Layout

A Contentful field editor that places entries on a CSS grid. One JSON field on a page holds its whole layout, so a page is the page entry and its real building blocks: no row, column or container entries.

Inside Contentful it works with the space's own entries. Opened on its own it runs as a playground with sample entries.

![The Page Layout editor: three cards over a picture, the second one selected](../../docs/images/page-layout.png)

## Set up the content type

On the content type of your pages:

1. Add a **JSON object** field with the ID `layout` and pick this app under its _Appearance_ tab.
2. Add a **References** field (many entries) with the ID `layoutEntries`: always the layout field's ID followed by `Entries`.
3. Hide that second field from editors: in the content type's list of fields, open its «…» and choose _Hide field when editing_. The app fills it by itself. Do not choose _Omit from API response_: the front end gets the entries through it.

[Installing the app](../../README.md#install-an-app-in-contentful) is the same as for the others. There are no settings. If the references field accepts only some content types, the picker offers only those.

### The list of references

Contentful follows links in reference, media and rich text fields, not in JSON, so an entry named only in the layout may not come with the page. The app therefore keeps `layoutEntries` in step with the layout:

- It holds each entry of the layout once, in the order of the layout, those in groups included. Do not edit it by hand: the next change overwrites it. That is why it is best hidden; the app writes a hidden field all the same.
- It is what makes Contentful know the page's entries. With it they are listed under the page's _References_, an entry says which pages link to it before it is archived or deleted, and the page can be published together with them. Contentful reads none of that out of a JSON field.
- It is written only together with a change you make to the layout, never when the page is opened.
- A list that is not localized holds the entries of the layout in every language.
- Without the field the editor works all the same and says what to add. If writing the list fails, the layout stays saved and a note says that the list is out of date; the next change writes it again.

### Ask the API for the page

Only the entries collection resolves links, and `include` says how deep:

```
GET /spaces/{space}/environments/{environment}/entries?content_type={pageType}&sys.id={pageId}&include=2
```

`items[0].fields.layout` is the layout. The entries it names are in `includes.Entry` (`include=1`, the default), and the images those entries link to are in `includes.Asset` (`include=2`). The Delivery API returns published entries only, so an entry can be missing: see [what the front end does itself](../../docs/grid-system.md#page-layout-a-css-grid-in-one-field).

## Editing

### Content

- **Add content** opens Contentful's picker; choose one entry or several. In the playground it is a menu of samples. With a group selected the button reads «Add to group 1» and adds to that group.
- **Entries** show their content type, status, title and first text. One whose first media field holds an image, and whose type has no long text or rich text field, is drawn as that picture, with its status when it is not published. An entry that is deleted, or that you may not read, is «Unknown entry», and its id stays in the layout.
- **Actions.** The «…» on an entry's card, as on Contentful's own reference cards, has «Edit», which opens the entry in Contentful's slide-in editor, and «Remove», which takes it off the page (the entry itself stays). «Edit» under the canvas does the same for the selected entry.
- **Groups** keep entries together, such as a picture and its text. Click an entry in a selected group to select that entry. An entry in a group has no place, size or layer of its own: the group has them.
- **Full screen** opens the same editor large: in Contentful a dialog as wide as the window, in the playground a modal over the whole page. What you change there is stored at once, as in the field; close the dialog when you are done. Editing an entry from there puts the dialog aside for Contentful's slide-in editor and brings it back when that closes.

### Place items

- **Screen sizes.** Phone writes `xs`, Tablet `md`, Desktop `xl`. A larger screen shows what it inherits from the smaller ones, and everything below is said per screen size.
- **Move** an item by dragging it; pull an edge to **resize** it, across as many columns or rows as you like. Both go by whole grid lines and are stored when you let go; Escape cancels. A moved item goes with the pointer and so does a pulled edge; a dashed outline snaps to the grid lines and shows where it will land, and on release the item glides into that place or size (it simply appears there if your system asks for reduced motion). Drag below the last row to make a new one. The lines can also be typed under «Position», in the panel below the canvas.
- **Undo a place.** When an item has its own place on a screen, «Use the phone's place» or «Use the tablet's place», beside «Position», drops it. When no smaller screen has one either, the button says «Let the grid place it».
- **Items without a place** stand where CSS grid puts them: row after row, in the order of the list, one cell each. So one can move when another item is placed or the order changes; «Move earlier» and «Move later» change the order.
- **Overlap** is two items that share grid cells. The later one in the list lies on top, unless a layer says otherwise (below).

With the keyboard: Tab reaches each item, arrow keys move it by a line, Shift and an arrow resize its end edge, Enter selects, Delete removes, Escape deselects.

### The page's grid

«Grid», beside the screen sizes, opens the grid's settings above the canvas, so that the grid changes under them as you type. They are the settings of the screen size that is chosen, and stay open until the button is pressed again. Each setting is a row: its name on the left, its controls on the right.

![The grid's settings open above three cards over a picture: columns, rows, spacing, alignment and auto-placement](../../docs/images/page-layout-grid.png)

- **Columns and rows.** One box per column or row, numbered; «+» adds one at the end and «−» removes the last. A number is a share of the space that is left: `3` and `2` is `3fr 2fr`. The sizes are typed, not dragged.
- **Other sizes.** Click a column's or row's size on the edge of the canvas, between the numbers of its two lines, to make it as large as its content, a fixed size, or anything between two sizes. The same can be typed in the settings: `auto`, `300px`, `minmax(200px, 1fr)`. A sidebar of `300px` beside a column of `1` is a fixed sidebar and a main column that takes the rest.
- **Auto-fit columns.** «Columns» is «Custom», a list of columns, or «Auto-fit»: the screen then makes as many equal columns as fit, each at least as wide as you say (`240px`), and wraps the rest. A row of cards is four across on a wide screen and one on a phone, without a word per screen size. How many columns there are is then the screen's to say, so at such a screen size no item is moved or pulled on the canvas and no place counts: the grid places every item, and «Size» says how much one takes. The canvas shows how many fit in the editor, which is narrower than the page. «Keep empty columns» matters only when there are too few items to fill one row: they then keep their width, and do not grow to fill it. «Custom» brings back the list a smaller screen has, or lists the columns that are on the canvas.
- **Spacing.** The space between columns and between rows, each as a CSS length (`24px`, `1.5rem`, `2%`). A larger screen inherits it; `0` takes it back there. The canvas shows it, and never less than a sliver, so that two items can always be told apart and picked up.
- **Alignment.** An item fills its place unless told otherwise. Two rows of four buttons say where all items stand across and down their place: filling it, at the start, in the middle or at the end; each button names itself when the pointer rests on it. Choosing what a screen would do anyway stores nothing.
- **Auto-placement.** Items without a place fill the grid «By rows» or «By columns», and «Fill gaps» lets a later item go into a hole that an earlier, larger one left. With that on, what is seen no longer follows the order of the list, which is also the order a screen reader reads.

| As many columns as fit, the first item covering two                                                                       | Two wide items, and the third gone back to fill the hole                                                        |
| ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| ![Three items in columns that are as many as fit; the first covers two columns](../../docs/images/page-layout-repeat.png) | ![Two items two columns wide, and a third in the hole beside the first](../../docs/images/page-layout-flow.png) |

### One item

A selected item has its own panel below the canvas: its name, what can be done with it («Edit», «Move earlier», «Move later», «Remove»), and its settings in the same rows.

- **Position** is its place, as the grid lines it runs between.
- **Size** is there for an item the grid places: how many columns and rows it takes, from 1 to 24, wherever it lands. A feature can be two columns wide without a place. On a screen with fewer columns than that, CSS grid adds columns to hold it, so say a smaller number for the phone.
- **Alignment** says where this item stands in its place, which then no longer follows the grid's.
- **Layer** says which item lies on top where two overlap, without changing the order: a whole number from -99 to 99, higher on top, 0 unless said. The two arrows beside it bring the item to the front or send it to the back with the nearest number that does it, and are off when it is there already or no number within the limits would do it.

| An item that stands at the end and the bottom of its place                                                                                 | A picture brought to the front                                                                    |
| ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| ![Three items in the middle of a tall row; the selected one stands at the end and the bottom](../../docs/images/page-layout-alignment.png) | ![The backdrop picture on layer 1, over the three cards](../../docs/images/page-layout-layer.png) |

## Stored value

Type: [`ILayoutValue`](../../packages/types/src/index.ts).

```json
{
    "grid": { "xs": { "columns": [1], "rowGap": "1rem" }, "md": { "columns": [3, 2], "columnGap": "24px" } },
    "items": [
        { "entry": "text-hero", "at": { "md": { "column": [1, 2], "row": [1, 2] } } },
        {
            "entry": "image-hero",
            "at": { "md": { "column": [2, 3], "row": [1, 2] } },
            "self": { "md": { "align": "center" } }
        }
    ]
}
```

Everything is per screen size (`xs`, `sm`, `md`, `lg`, `xl`), stored only where it differs from the smaller screens. Each property inherits by itself; a place (`at`) is inherited whole.

**The grid**

- `grid.*.columns`, `grid.*.rows`: a list of sizes. A number is a share (`3` is `3fr`); a string is another size as CSS writes it: `"auto"`, `"min-content"`, `"max-content"`, a length such as `"300px"`, or `"minmax(200px, 1fr)"`, written with that one space. Rows that are not listed are as tall as their content.
- `grid.*.columns`, in place of a list: `{ "repeat": "auto-fit", "min": "240px" }`, as many columns as fit, each at least `min` wide, a length above 0 (CSS `repeat(auto-fit, minmax(min(240px, 100%), 1fr))`). `"auto-fill"` keeps the columns that hold nothing. At a screen size where it holds, no place (`at`) counts.
- `grid.*.columnGap`, `grid.*.rowGap`: the space between columns and between rows, as a CSS length (a number with `px`, `rem`, `em`, `%`, `vw`, `vh` or `ch`, or `0`). Absent means none.
- `grid.*.justifyItems`, `grid.*.alignItems`: where items stand across and down their place: `"start"`, `"center"`, `"end"` or `"stretch"`. Absent means `stretch`, which fills it.
- `grid.*.flow`: how items without a place fill the grid: `"row"`, `"column"`, `"row dense"` or `"column dense"` (CSS `grid-auto-flow`). Absent means `row`.

**The items**

- `items`: in order. Each is an entry (`entry`) or a group (`items`, a list of entries). The same entry may appear more than once. An entry inside a group is `{ "entry": … }` and nothing more.
- `items[].at`: where an item stands, as grid lines counted from 1: `[1, 3]` is from line 1 to line 3. Absent means CSS grid places it.
- `items[].self`: what one item says for itself.
    - `justify`, `align`: where it stands in its place, with the grid's four words. Absent means what the grid says.
    - `spanColumns`, `spanRows`: how many columns and rows it covers where the grid places it, a whole number from 1 to 24 (CSS `grid-column: span 2`). Absent means 1. They count only where no place does.
    - `layer`: which item lies on top where two overlap, a whole number from -99 to 99 (CSS `z-index`). Absent means 0; of one layer the later item in the list lies on top.

**Nothing, and something else**

- A layout with nothing in it is not stored at all: the field is empty.
- A value that is not a layout is shown as such and left alone until someone chooses to start again. That includes a layout with a key or a word this version does not know.

How to render it, and what of CSS grid it leaves out, is in [the grid documentation](../../docs/grid-system.md#page-layout-a-css-grid-in-one-field).

## Develop

```bash
yarn workspace @custom-apps/page-layout dev    # http://localhost:3005
```

To try the app as Contentful runs it, without a space: `yarn workspace @custom-apps/page-layout build && node scripts/fake-contentful.mjs`, from the repository root.

- `src/layout/` holds the pure functions: what applies at a screen size, every edit, and `toCss`. It imports neither React, Forma 36 nor Contentful.
- The look is Forma 36, Contentful's design system. Its component is used wherever it has the part, and its icon wherever it has one; the four it lacks are in `src/components/icons.ts`, made from Phosphor as Forma makes its own; `LayoutEditor.module.css` styles only the canvas and what lies on it, in Forma's tokens. No colour or size of our own where it has one.
- Full screen is two things. In the playground it is Forma 36's `Modal`. Inside Contentful the app's frame is only as wide as its field, so Contentful opens the app once more in a dialog (`src/contentful/fullScreen.ts`); that frame has no field, and sends what it stores over a `BroadcastChannel` to the editor in the field, which writes it.
- A file's interfaces and type aliases are in `<File>.types.ts(x)` beside it.
- `src/entries.ts` is what the editor knows about entries. `src/contentful/` answers it from the space and keeps the list of references; the editor and `src/layout/` import nothing from it.
