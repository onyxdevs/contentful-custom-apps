# Table

A Contentful field editor for simple text tables: add, remove and duplicate rows, add and remove columns, and mark the first row or column as a header.

![The Table editor next to the JSON it stores](../../docs/images/table.png)

![Building a table from scratch](../../docs/images/table-demo.gif)

Assign it to a **JSON object** field. Installation steps are in the [root README](../../README.md#install-an-app-in-contentful).

## Stored value

Type: [`ITableValue`](../../packages/types/src/index.ts).

```json
{
    "rows": [
        ["Size", "EU", "UK"],
        ["Small", "36", "8"],
        ["Medium", "38", "10"]
    ],
    "headerRow": true,
    "headerColumn": true
}
```

- `rows` is always rectangular: every row has the same number of cells. Empty cells are `""`.
- `headerRow`: render `rows[0]` as column headers (`<th scope="col">`).
- `headerColumn`: render the first cell of each row as a row header (`<th scope="row">`).
- A table with no rows is not stored at all: the field is empty.

## Copy and paste

- **Paste from a spreadsheet.** Copy cells in Excel, Numbers or Google Sheets, press the paste button, paste, confirm.
- **Copy between entries.** The copy button puts the table on the clipboard as JSON; paste it into another table field.

Pasting replaces the current rows and keeps the header settings. Rows of different lengths are padded with empty cells.

Removing a row or column that contains text asks for confirmation first.

## Develop

```bash
yarn workspace @custom-apps/table dev    # http://localhost:3004
```
