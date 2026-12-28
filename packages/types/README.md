# @custom-apps/types

TypeScript types and constants for the JSON values the apps store: `TAlignmentValue`, `TColumnResponsivenessValue`, `TSpacingValue`, `ITableValue`, `ILayoutValue`, plus `BREAKPOINTS` and `BREAKPOINT_MIN_WIDTHS`, and what a layout may say: `GRID_ALIGNS`, `GRID_FLOWS`, `GRID_REPEATS`, `LAYER_LIMIT` and `SPAN_LIMIT`.

A front end that renders these values can import the same types the editors are written against. The package is private for now and consumed as TypeScript source inside this repository.
