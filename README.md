# Contentful Custom Apps

[![CI](https://github.com/onyxdevs/contentful-custom-apps/actions/workflows/ci.yml/badge.svg)](https://github.com/onyxdevs/contentful-custom-apps/actions/workflows/ci.yml)
[![License: MIT + Commons Clause](https://img.shields.io/badge/license-MIT%20%2B%20Commons%20Clause-blue.svg)](LICENSE)

Custom apps for [Contentful](https://www.contentful.com/), built on the [App Framework](https://www.contentful.com/developers/docs/extensibility/app-framework/): five field editors you install into your own organization. Page Layout places a page's entries on a CSS grid, in one field; three more let editors lay out a page on a responsive 12-column grid without touching code; the fifth edits simple tables.

| App                                                           | What editors control, per screen size                                                                           | Stored in                                              |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| [Page Layout](apps/page-layout)                               | Where each entry stands on the page's grid, its size, alignment and layer; the grid's columns, rows and spacing | a JSON object field, and a list of references it keeps |
| [Grid Alignment](apps/grid-alignment)                         | Flex direction, cross-axis, main-axis and text align                                                            | a JSON object field                                    |
| [Grid Column Responsiveness](apps/grid-column-responsiveness) | Column width, offset, order and visibility                                                                      | a JSON object field                                    |
| [Grid Spacing](apps/grid-spacing)                             | Top, right, bottom and left spacing                                                                             | a JSON object field                                    |
| [Table](apps/table)                                           | Rows and columns of text, header row and column                                                                 | a JSON object field                                    |

![The Page Layout editor: three cards over a picture, the second one selected](docs/images/page-layout.png)

![The table editor being filled in, with the stored JSON updating beside it](docs/images/table-demo.gif)

Each app is independent: install only the ones you need. How the three grid apps fit together, how Page Layout does without them, and how to turn their values into CSS, is explained in [docs/grid-system.md](docs/grid-system.md).

## Background

I wrote these apps in 2022–2023, on Create React App and React 17, and they sat untouched for years. In 2026 they were rebuilt on a current stack (Vite, React 19, Forma 36 v6), given tests, a cleaner stored format and a local playground, and published here. The editors look and work much as they did; nearly everything underneath is new. Page Layout is the exception: it was written in 2026, for pages that are easier to lay out on one CSS grid than with row and column entries.

## Try it locally

You do not need a Contentful account to see the editors work.

```bash
corepack enable      # the repo pins Yarn 4 via "packageManager"
yarn install
yarn dev
```

| App                        | URL                   |
| -------------------------- | --------------------- |
| Grid Column Responsiveness | http://localhost:3001 |
| Grid Spacing               | http://localhost:3002 |
| Grid Alignment             | http://localhost:3003 |
| Table                      | http://localhost:3004 |
| Page Layout                | http://localhost:3005 |

Opened directly in a browser tab, an app runs in a **playground**: the real editor wired to an in-memory field, next to a live view of the JSON it would store. Inside Contentful the same build talks to the real field instead.

Requires Node.js 22.12 or newer.

## Install an app in Contentful

The steps are the same for every app; `table` is used as the example. Page Layout also needs a second field on the content type: see [its README](apps/page-layout/README.md#set-up-the-content-type).

1. **Create the app definition** (once per organization):

    ```bash
    yarn workspace @custom-apps/table create-app-definition
    ```

    When asked, choose the **Entry field** location and the **JSON object** field type.

2. **Build and upload the bundle.** Contentful hosts it for you:

    ```bash
    yarn workspace @custom-apps/table build
    yarn workspace @custom-apps/table upload
    ```

3. **Install the app** into a space and environment from _Apps → Custom apps_.
4. **Use it on a field**: in your content model add a _JSON object_ field, open its _Appearance_ tab and pick the app.

To develop against a real space, point the app definition's URL at the dev server (for example `http://localhost:3004`) and run `yarn workspace @custom-apps/table dev`.

## Repository layout

```
apps/
  grid-alignment/              one Vite app per editor
  grid-column-responsiveness/
  grid-spacing/
  page-layout/
  table/
packages/
  types/                       TypeScript types for the stored JSON values
  shared/                      SDK hooks, playground, breakpoint table, test helpers
docs/
  grid-system.md               how the grid apps fit together, and how to render a page layout
scripts/
  capture-media.mjs            retakes the pictures in docs/images
  fake-contentful.mjs          runs Page Layout as Contentful does, without a space
```

## Scripts

| Command                                 | What it does                                                                                       |
| --------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `yarn dev`                              | Start every app's dev server                                                                       |
| `yarn workspace @custom-apps/<app> dev` | Start one app                                                                                      |
| `yarn build`                            | Build every app into `apps/<app>/dist`                                                             |
| `yarn test`                             | Run all tests once (`yarn test:watch` to watch)                                                    |
| `yarn type-check`                       | Type-check every workspace                                                                         |
| `yarn lint` / `yarn lint:fix`           | ESLint and Stylelint                                                                               |
| `yarn format` / `yarn format:check`     | Prettier                                                                                           |
| `yarn docs:media`                       | Retake every picture in `docs/images` from the running apps (needs Chrome, and ffmpeg for the GIF) |

## Design notes

- **Opening an entry never changes it.** An editor writes to the field only when the user changes something, so viewing a published entry does not flip it to "Changed".
- **Values are sparse and mobile-first.** Only what was chosen is stored; anything absent inherits from the nearest smaller breakpoint. Clearing the last value empties the field, so Contentful's "required" validation works as expected.
- **Invalid input is never stored.** Text that is not valid yet (`16` on the way to `16px`) is shown and flagged, while the field keeps its last valid value.
- **Read-only fields are respected.** Controls are disabled when the user may not edit the field.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md). Security issues: see [SECURITY.md](SECURITY.md).

## Licence

[MIT with the Commons Clause](LICENSE): use, modify and share it freely, including inside commercial projects, but do not sell it. "Sell" means offering a paid product or service whose value comes substantially from this software. Because of that restriction this is source-available rather than OSI-approved open source.

---

Not affiliated with or endorsed by Contentful. "Contentful" is a trademark of Contentful GmbH.
