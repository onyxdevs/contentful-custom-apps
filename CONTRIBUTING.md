# Contributing

Thanks for helping out. Bug reports with the stored JSON attached are as valuable as code.

## Development setup

```bash
corepack enable      # the repo pins Yarn 4 via "packageManager"
yarn install
yarn dev             # every app, each on its own port (see README)
```

- Node.js 22.12 or newer.
- You do not need a Contentful account: opened directly, each app runs in a playground against an in-memory field and shows the JSON it would store.
- A pre-commit hook runs Prettier, ESLint and Stylelint on staged files.

## Before opening a pull request

CI runs exactly these, on Node 22 and 24:

```bash
yarn type-check
yarn lint
yarn format:check
yarn test
yarn build
```

## Tests

Tests live next to the code as `*.test.ts(x)` and run with Vitest and Testing Library.

- Editors are tested through the UI with `renderEditor` from `@custom-apps/shared/testing`, asserting the **exact value stored** in the mock field.
- A fix needs a test that fails without it.
- Include the negative cases: what must not be stored matters as much as what is.

## Changing a stored value's shape

The JSON these apps store is their public interface: front ends read it. If a change alters it, update `packages/types`, the app's README and `docs/grid-system.md` in the same pull request, and say so in the description.

## Types

Interfaces are prefixed `I`, type aliases `T` and enums `E`. A file's interfaces and type aliases live beside it in `<File>.types.ts` (`.types.tsx` for a `.tsx` file) and are imported from there; tests and `packages/types` are the exceptions.

## Commit messages

One tag, then an imperative summary; optional bullet points explaining _why_:

```
[FIX] Offer text-align values in the alignment Text column

- It listed the justify-content options, so "left" and "right" could not be chosen.
```

Tags in use: `[FEAT]`, `[FIX]`, `[TEST]`, `[DOCS]`, `[CHORE]`, `[CI]`.

## Project layout

| Path              | What it is                                     |
| ----------------- | ---------------------------------------------- |
| `apps/*`          | One Vite app per field editor                  |
| `packages/types`  | Types and constants for the stored JSON        |
| `packages/shared` | SDK hooks, playground, shared UI, test helpers |

By contributing you agree that your contribution is licensed under the project's [licence](LICENSE): MIT with the Commons Clause.
