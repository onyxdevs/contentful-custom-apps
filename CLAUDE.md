# Contentful Custom Apps

Five Contentful App Framework field editors (JSON object fields): three for a responsive 12-column grid, one for tables, and `page-layout`, which places entries on a CSS grid. Yarn 4 monorepo, Vite 8, React 19, Forma 36 v6, TypeScript 6.0, Vitest. Node >= 22.12 (`nvm use`).

<!-- Maintainer note: keep this file short. Add a line only when the same mistake happens twice. -->

## Layout

| Path              | Role                                                                    |
| ----------------- | ----------------------------------------------------------------------- |
| `apps/*`          | One Vite app per editor. `src/main.tsx` calls `mountFieldApp`.          |
| `packages/types`  | Types + constants for the stored JSON. The apps' public interface.      |
| `packages/shared` | `useFieldValue`, mock SDK, playground, `BreakpointTable`, test helpers. |

Workspace packages are consumed as TypeScript source (no build step, no `dist`).

## Commands

```bash
yarn dev                                   # all apps: 3001 responsiveness, 3002 spacing, 3003 alignment, 3004 table, 3005 page-layout
yarn workspace @custom-apps/table dev       # one app
yarn test                                  # vitest, all workspaces
yarn vitest run apps/table                 # one app's tests
yarn docs:media                            # regenerate docs/images (needs yarn dev running, Chrome, ffmpeg)
yarn type-check && yarn lint && yarn format:check && yarn test && yarn build   # what CI runs
```

Opened outside Contentful's iframe, an app renders the playground (in-memory field + live JSON). Use it to look at a change; there is no need for a Contentful space. `page-layout`'s code for inside Contentful (`src/contentful/`) is tried with `scripts/fake-contentful.mjs`.

## Working agreements

- Commits: one tag + imperative summary, bullets explain _why_. Tags: `[FEAT] [FIX] [TEST] [DOCS] [CHORE] [CI]`.
- Interfaces are prefixed `I`, type aliases `T`, enums `E` (lint-enforced).
- A file's interfaces and type aliases live beside it in `<File>.types.ts` (`.types.tsx` for a `.tsx` file), exported, and are imported from there. Tests and `packages/types` are the exceptions.
- A fix needs a test that fails without it. Assert the exact stored value.
- `*.pdf` and `_private/` are git-ignored client reference material: never commit, quote or name the client from them.

## Invariants

- An editor never writes on mount. `useFieldValue` writes only from `setValue`.
- Responsive values are sparse: go through `setResponsiveProperty`, which drops empty breakpoints and returns `undefined` (field emptied) when nothing is left.
- Invalid text (spacing, order) is kept in local state and flagged; it is never passed to `setValue`.
- Changing a stored shape means updating `packages/types`, the app README and `docs/grid-system.md` together.

## Gotchas

- TypeScript is held at 6.0.x: `typescript-eslint` supports `< 6.1` only. Do not bump to 7 until it does.
- Licence is MIT + Commons Clause (no selling): describe the project as source-available, not open source.
- `eslint.config.js` and `.prettierrc` mirror pipework / inkwell-oasis (sibling repos): change them there too. `yarn lint` runs with `--max-warnings 0`.
- Parameters must be camelCase (lint): take a component as `editor` and alias it (`const Editor = editor`).
- `eslint-plugin-react` is pinned to 7.37.5 with a fixed `settings.react.version`: its `detect` mode crashes on ESLint 10.
- Forma 36's `Accordion` panel becomes visible one animation frame after the click. In tests use `openAccordion` before querying controls by role or typing into them.
- `@contentful/react-apps-toolkit` is deliberately not used: it does not export its SDK context, so a mock SDK cannot be injected.
- `vite.config.ts` must import `../../vite.shared.ts` with the extension (Vite's native config loader).
