# Contributing

Bug reports, fixes, tests and documentation are welcome. Please open an
[issue](https://github.com/floreysoft/formsey/issues) before you start with a larger change.

## Setup

See [Development](README.md#development) for the requirements. In short:

```
npm install
npm start          # playground with hot reload
npm run typecheck
npm test
```

## Guidelines

- A field lives in one file, `packages/<package>/<Name>Field.ts`, and
  registers itself at the end of the file. Export it from `index.ts` as well.
- Extend `LabeledField` (or `InputField` for text inputs). It takes care of
  the label, help text, errors and most of the accessibility. Use the ids and
  states it provides: `controlId`, `describedBy`, `ariaInvalidState`.
- Fields must be usable with the keyboard and have a name for screen readers.
- Texts belong into [Messages.ts](packages/formsey-core/Messages.ts), in
  English, German, Spanish, French and Portuguese.
- Colors and sizes are CSS custom properties with a fallback:
  `var(--formsey-border, #80808099)`.
- Do not commit compiled files. `npm run clean` removes them.

## Tests

Tests are in `packages/<package>/test/*.spec.ts` and run in headless Chrome.
[library-tests.ts](packages/formsey-fields-native/test/library-tests.ts)
contains the tests for libraries based on third party components, `fields.spec.ts`
the ones for the native fields. Both include an accessibility check: add new
field types to their lists. Run a single file with

```
npx web-test-runner --files packages/formsey-core/test/core.spec.ts
```

By contributing you agree that your contribution is licensed under the
[MIT license](LICENSE).
