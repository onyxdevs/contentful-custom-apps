# @custom-apps/shared

Code every app shares. Private; consumed as TypeScript source.

| Export                           | Purpose                                                                                                                                                               |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mountFieldApp`                  | Entry point: connects to Contentful inside its iframe, shows the playground otherwise. Its `dialog` option is what the app shows when Contentful opens it as a dialog |
| `useFieldValue`                  | Reads and writes the field's JSON value; never writes on mount                                                                                                        |
| `FieldSdkProvider`               | Provides the SDK and keeps the iframe as tall as its content                                                                                                          |
| `createMockFieldSdk`             | In-memory field used by the playground and the tests                                                                                                                  |
| `setResponsiveProperty`          | Sets or removes one property of a sparse per-breakpoint value                                                                                                         |
| `@custom-apps/shared/responsive` | The same, for code that must not pull in React or Contentful                                                                                                          |
| `useInvalidDrafts`               | Text that is not a value yet, kept per input and never stored                                                                                                         |
| `BreakpointTable`                | One row per breakpoint, one column per property                                                                                                                       |
| `@custom-apps/shared/testing`    | `renderEditor` and `openAccordion` for tests                                                                                                                          |
