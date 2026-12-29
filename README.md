# Formsey

[![npm](https://img.shields.io/npm/v/@formsey/core.svg)](https://www.npmjs.com/package/@formsey/core)
[![license](https://img.shields.io/npm/l/@formsey/core.svg)](LICENSE)

Responsive forms from JSON definitions, built with Web Components and [Lit](https://lit.dev).

A form is described by a plain JSON **definition**. Formsey renders it with a
**library** of field components, keeps the **value** (also plain JSON) in sync
and reports changes and validation errors through events. Layouts are
responsive to the width of the form itself, not of the viewport, so the same
form works in a sidebar and on a full page.

## Quick start

```
npm install @formsey/fields-native
```

```html
<!doctype html>
<meta charset="utf-8">
<formsey-form></formsey-form>

<script type="module">
  // Importing a field package registers its components
  import '@formsey/fields-native'

  const form = document.querySelector('formsey-form')
  form.definition = {
    type: "form",
    layout: {
      // one column on narrow forms, two columns from 568px
      xs: { formatter: "columns", columns: [1], padding: "wide" },
      m: { formatter: "columns", columns: [1, 1], gaps: "wide", padding: "wide" }
    },
    fields: [
      { type: "string", name: "firstName", label: "First name", required: true },
      { type: "string", name: "lastName", label: "Last name" },
      { type: "email", name: "email", label: "Email", helpText: "We will never share your address" },
      { type: "button", buttonType: "submit", text: "Send", theme: "primary" }
    ]
  }
  form.value = { firstName: "Ada" }

  form.addEventListener('change', e => console.log(e.detail.name, 'changed', form.value))
  // Only fires if all fields are valid
  form.addEventListener('submit', e => console.log('send', e.detail.value))
</script>
```

### Without a build step

The package `formsey` contains a bundle with all native fields and Lit:

```html
<script type="module" src="https://unpkg.com/formsey"></script>
```

Use the bundle on its own. An application that imports the packages as well
would load Lit and the components twice.

### Theme

The form works without any settings and takes over the font and the text color
of the page. Colors, fonts and spacing are CSS custom properties, set either on
the page or with `settings`. See [demo/src/settings.ts](demo/src/settings.ts)
for a complete example:

```js
form.settings = {
  mode: "auto", // "light" (default), "dark" or "auto" to follow the operating system
  colors: { light: { "--formsey-accent-color": "#d97706", /* ... */ }, dark: { /* ... */ } },
  fonts: { "--formsey-font": "14px system-ui" },
  spacing: { "--formsey-space-narrow": "8px", "--formsey-space-wide": "16px" }
}
```

These variables change the layout of the native fields. All of them are optional:

| Variable | Default | Changes |
|----------|---------|---------|
| `--formsey-space-narrow`, `--formsey-space-wide` | `8px`, `16px` | Gaps between fields, and all spacing without a variable of its own |
| `--formsey-input-height` | `2em` | Height of inputs and buttons |
| `--formsey-input-padding` | `--formsey-space-narrow` | Space within inputs, dropdowns and their options |
| `--formsey-input-font` | the one of the form | Text in inputs and dropdowns |
| `--formsey-button-padding` | `--formsey-space-narrow` | Space within buttons with a text and tabs |
| `--formsey-button-font`, `--formsey-button-color`, `--formsey-button-background`, `--formsey-button-border`, `--formsey-button-radius` | those of the form | Font, text, background, color of the border and corners of buttons. `transparent` for buttons without a frame |
| `--formsey-primary-background`, `--formsey-primary-background-hover`, `--formsey-primary-color`, `--formsey-primary-border` | `--formsey-accent-color`, the same, `--formsey-accent-contrast`, `--formsey-border` | Colors of buttons with the `theme` `primary` |
| `--formsey-primary-transform` | `uppercase` | `none` keeps the text of these buttons as it is |
| `--formsey-border-radius` | `3px` | Corners |
| `--formsey-link-color`, `--formsey-link-font`, `--formsey-link-decoration` | `--formsey-accent-color`, the one of the form, `underline` | Text of the field type `link`. It is always underlined below the mouse |
| `--formsey-border-focus` | `--formsey-accent-color` | Border of the focused control |
| `--formsey-border-hover` | a bit stronger than the border | Border of the control under the mouse |
| `--formsey-error-text-color` | `#b91c1c` | Label, border and message of a field with an error |
| `--formsey-error-background` | a light tint of the error color | Lies over the background of a control with an error |
| `--formsey-error-layout` | `pill` | Where the message of an error is. `pill`: below the control, on top of what comes next, so that nothing moves. In a `table` it is visible while the mouse is over the cell or the user is in it. `line`: a text in a line of its own |
| `--formsey-error-pill-color`, `--formsey-error-pill-background`, `--formsey-error-pill-border` | the error color mixed with `--formsey-color`, on a light tint of it, `1px solid` | Text, background and border of the pill. The background lies on the one of the form. If that is missing or translucent, there is white or, with a light `--formsey-color`, almost black below it |
| `--formsey-error-pill-font`, `--formsey-error-pill-padding`, `--formsey-error-pill-radius` | `--formsey-help-font`, `.2em .75em`, `1em` | Font, space and corners of the pill |
| `--formsey-error-pill-shadow`, `--formsey-error-pill-gap` | a soft shadow, `3px` | Shadow of the pill, and its distance to the control |
| `--formsey-success-color`, `--formsey-warning-color`, `--formsey-confirm-color` | `#15803d`, `#b45309`, `#b91c1c` | The `theme` `success`, `warning` and `danger` of texts, bars, rows and buttons. The red of bars and rows is mixed with a bit of the color of the text, unless you set the variable. In dark forms the color of a `link` with a `theme` is always mixed with the one of the text |
| `--formsey-focus-shadow` | an inner line in the color of the focus | Shadow of the focused input, `none` switches it off |
| `--formsey-label-padding` | `--formsey-space-narrow` | Space around labels |
| `--formsey-label-font`, `--formsey-label-color` | those of the form | Labels |
| `--formsey-label-color-focus` | `--formsey-accent-color` | Label of the focused field |
| `--formsey-label-opacity` | `0.8` | Labels of the other fields |
| `--formsey-required-marker` | `"●"` | Text after the label of a required field, with quotes |
| `--formsey-required-color` | the one of the label | Color of the marker |
| `--formsey-help-font` | the one of the form, smaller | Help texts and error messages |
| `--formsey-help-text-color`, `--formsey-help-text-opacity` | the one of the form, `0.8` | Help texts |
| `--formsey-help-text-padding` | `--formsey-space-narrow` | Space around help texts |
| `--formsey-help-text-order` | `0` | `-1` shows the help text above the control |
| `--formsey-checkbox-size` | `1.5em` | Checkboxes and radio buttons |
| `--formsey-checkbox-border` | `--formsey-border` | Color of the border of checkboxes and radio buttons |
| `--formsey-template-background` | `--formsey-shade` | Background of `templateText` |
| `--formsey-table-border`, `--formsey-table-line` | `1px solid` in the color of borders | Borders around a `table` and between its rows, `none` for a table without lines |
| `--formsey-table-header-background`, `--formsey-table-header-font` | a light shade, bold and a bit smaller | Header of a `table`. The background lies above the one of the form. The font is the one of the texts, a relative size like `.9em` refers to the default size of the header |
| `--formsey-table-cell-padding`, `--formsey-table-row-gap` | `--formsey-input-padding`, `.5em` | Space within the cells of a `table`, and between rows with inputs |
| `--formsey-table-bleed` | `0px` | How far a `table` reaches over the fields around it at both sides. With the space within the cells its texts are in line with the other fields. Not for tables with rows to select |
| `--formsey-scrollbar-color`, `--formsey-scrollbar-color-hover`, `--formsey-scrollbar-track` | a shade of the color of the texts, `--formsey-background` | Colors of the scrollbars, not in Firefox |
| `--formsey-scrollbar-size`, `--formsey-scrollbar-inset`, `--formsey-scrollbar-radius` | `.75em`, `0`, `0` | Width of the scrollbars, their distance to the edge, which is part of the width, and their corners |
| `--formsey-selected-background`, `--formsey-selected-color` | a light shade of `--formsey-accent-color`, the color of the texts | Selected rows of a `table` and entries of a `tree` |
| `--formsey-table-selected-shadow` | a line in `--formsey-accent-color` at the left | Shadow of the selected rows of a `table`, `none` for only a color |
| `--formsey-table-group-padding`, `--formsey-table-group-weight`, `--formsey-table-row-radius` | the usual spacing, `bold`, `0` | Headings of the groups of a `table`, and corners of its rows |
| `--formsey-tree-padding`, `--formsey-tree-node-radius` | `0` | Space around the entries of a `tree`, and their corners |
| `--formsey-popup-border`, `--formsey-popup-radius` | `--formsey-border`, `--formsey-border-radius` | Color of the border and corners of dialogs, popups and menus |
| `--formsey-menu-font`, `--formsey-menu-padding`, `--formsey-menu-item-height`, `--formsey-menu-item-padding` | the font of the form, half of `--formsey-space-narrow`, `--formsey-input-height`, the usual spacing | Menus and their entries |
| `--formsey-menu-chevron` | `inline` | `none` hides the arrow of buttons that open a menu |
| `--formsey-dialog-title-background`, `--formsey-dialog-title-color`, `--formsey-dialog-title-font`, `--formsey-dialog-title-padding` | `--formsey-accent-color`, `--formsey-accent-contrast`, the one of the form, `--formsey-space-wide` | Title of dialogs. The colors and the space are also those of the title of `pages` |
| `--formsey-dialog-actions-padding`, `--formsey-dialog-button-width` | `--formsey-space-wide`, `0` | Space around the buttons of a dialog, and how wide they are at least |
| `--formsey-markdown-padding`, `--formsey-markdown-margin` | `--formsey-space-narrow`, the usual spacing | Space around the text of `markdown`, and above its first and below its last line |

`spacing: { "--formsey-error-layout": "line" }` in the settings brings back the error messages of version 0.7.5. So
does `formsey-form { --formsey-error-layout: line }` in the style sheet of the page. The variable can also be set
for a part of the page and changed at any time.

## Packages

| Package | Content |
|---------|---------|
| [`@formsey/core`](packages/formsey-core) | `<formsey-form>`, the field base classes, the registry, layouts and events. No visible fields. |
| [`@formsey/fields-native`](packages/formsey-fields-native) | The "native" library: fields built on plain HTML controls. This is the complete one, with sections, tabs, tables, dialogs and more. |
| [`@formsey/fields-native-extended`](packages/formsey-fields-native-extended) | Heavier native fields: `markdown`, `sourceCode` (Ace), `templateText` and `signature`. |
| [`@formsey/fields-icon`](packages/formsey-fields-icon) | The field type `icon` to pick one of more than 5,000 icons. They are only loaded when the user opens the popup. |
| [`@formsey/fields-compound`](packages/formsey-fields-compound) | Fields composed of other fields: `name` and `address`. |
| [`@formsey/fields-material`](packages/formsey-fields-material) | The "material" library: input fields rendered with `@material/web`. |
| [`@formsey/fields-vaadin`](packages/formsey-fields-vaadin) | The "vaadin" library: input fields rendered with Vaadin components. |
| [`formsey`](packages/formsey) | All native fields in one package, plus the bundle for the use without a build step. |

## All field types, and forms written by AI agents

[AI-GUIDE.md](packages/formsey-core/AI-GUIDE.md) lists every field type with its
properties and the format of its value, and tells which one to choose. It is
written for AI agents that create forms and is part of `@formsey/core`, so a line
like this in the `AGENTS.md` or `CLAUDE.md` of your project is enough:

```markdown
Before you create or change a form, read node_modules/@formsey/core/AI-GUIDE.md.
```

## Concepts

### Definitions and values

Every field definition has a `type` that selects the component. `name` is the
key of the field in the value of the enclosing form; a field without a name
contributes no value. The definition types are documented in
[FieldDefinitions.ts](packages/formsey-core/FieldDefinitions.ts).

Forms nest. A nested form with a name creates a nested object in the value, and
fields are addressed by **paths** such as `address.city` or `guests[0].name`.
Paths are what events carry in `detail.name`, what validation errors are keyed
by and what `form.getValue(path)`, `form.setValue(path, value)` and
`form.focusField(path)` accept.

Field types of the native library:

- Input: `string`, `text`, `email`, `password`, `phone`, `url`, `search`, `number`, `range`, `date`, `time`, `datetime`, `month`, `week`, `duration`, `timer`, `color`, `upload`, `imageUpload`, `hidden`
- Choice: `checkbox`, `switch`, `checkboxes`, `multipleChoice`, `list`, `select`, `combobox`, `toggle`, `images`, `locale`, `timezone`, `currency`, `numberUnit`, `scale`, `grid`, `tree`, `picker`
- Display: `title`, `label`, `numberFormat`, `currencyFormat`, `dateFormat`, `progress`, `image`, `youtube`, `iframe`, `template`, `button`, `link`
- Containers: `form`, `panel`, `optionalSection`, `repeatingSection`, `selectableSection`, `tabs`, `pages`, `popupSection`, `dialogSection`, `responsivePanel`, `horizontalSplitPanel`, `verticalSplitPanel`, `table`
- Extended: `markdown`, `sourceCode`, `templateText`, `signature`
- Compound: `name`, `address`

### Fields that depend on others

`visible` shows a field depending on what the user has entered elsewhere.
`required`, `disabled` and `readonly` can depend on it as well, and so can the
options of a field:

```json
{ "type": "text", "name": "body", "visible": { "field": "method", "is": ["POST", "PUT"] } }
```

Rules are data, never code. The value
of a hidden field is not part of the value of the form, but comes back together
with the field. All conditions are described in the
[guide](packages/formsey-core/AI-GUIDE.md#fields-that-depend-on-others) and in
[Rules.ts](packages/formsey-core/Rules.ts).

### Saved definitions

`migrateDefinition(definition)` upgrades a definition that has been saved with
an older version of Formsey. It returns a copy.

### Layouts

`layout` maps sizes to layouts. The size is derived from the width of the
field: `xs` below 320px, `s` below 568px, `m` below 768px, `l` below 1024px and
`xl` above (override with `layout.breakpoints`). A size without its own layout
uses the layout of the next smaller size.

Each layout names a formatter (see [Layouts.ts](packages/formsey-core/Layouts.ts)):

| Formatter | Arranges fields |
|-----------|-----------------|
| `columns` | in columns of relative widths, e.g. `columns: [2, 1]` |
| `areas` | in named grid areas, e.g. `areas: ["firstName lastName", "email email"]` |
| `flex` | in a row or column with alignment, wrapping and grow factors |
| `table` | as table columns (used by `table`) |

All of them accept the box properties `margin`, `padding`, `elevation`,
`border` and `backgroundColor`. Register your own with `registerFormatter()`.

### Events

Fields dispatch custom events that reuse the native event names. They are
defined in [Events.ts](packages/formsey-core/Events.ts).

| Event | When | `detail` |
|-------|------|----------|
| `load` | the definition has been rendered for the first time | `{ definition, value, library, settings }` |
| `input` | on every edit | `{ name, value }`: path of the edited field, value of the form |
| `change` | a value has been committed | `{ name, value }` |
| `click` | a named button has been clicked | `{ name, value }` |
| `drag` | an item is dragged out of a `tree` with `draggable` | `{ name, value, phase, x, y }`: the item, `start`, `move`, `drop` or `cancel`, and the position in the window |
| `focus` / `blur` | a field received or lost focus | `{ name }` |
| `invalid` | validation found errors | `InvalidErrors`: a `Map` from field path to error |
| `submit` | a valid form is submitted | `{ value }`. Cancel it to prevent the native submit of a form with an `action` |
| `reset` | the form is reset to the value set by the application | |

### Validation

`form.reportValidity()` validates all fields, shows the messages and moves the
focus to the first invalid field. `form.checkValidity()` validates silently.
Both return whether the form including all nested fields is valid and lead to
an `invalid` event with all errors, which are also available as `form.errors`.

Show errors that come from elsewhere, for example from a server, with
`setCustomValidity`. They disappear when the user changes the field:

```js
import { InvalidError, InvalidErrors } from '@formsey/core'

form.setCustomValidity(new InvalidErrors([["email", new InvalidError("This address is already registered", true)]]))
```

### Languages

The texts of Formsey itself are available in English, German, Spanish, French and
Portuguese. They follow the `lang` attribute of the page. `setLanguage("de")`
selects a language, `registerMessages(locale, messages)` adds one (see
[Messages.ts](packages/formsey-core/Messages.ts) for the keys).

The errors of inputs are texts of the browser, in its own language. Messages with
the names of `ValidityState` replace them:

```js
registerMessages("en", { formsey: { validity: { patternMismatch: "This is not a valid code" } } })
```

### Libraries and the registry

A library is a named set of components. `getLibrary("native")` returns it. Set
`form.library` to choose one, by default the first registered library is used.
Field types a library does not provide are looked up in the other registered
libraries, which is how the material and vaadin libraries reuse the native
containers.

The library can be replaced at any time, e.g. to let users choose the look:

```js
form.library = getLibrary("material")
```

The form is rendered anew with the other fields. The value, the errors, the
defaults the user has cleared and the selected tab or page are kept. A field
that has a state of its own hands it over with `saveState` and `restoreState`.
The setting `mode` (`light`, `dark` or `auto`) applies to all three libraries.

Fields next to each other are aligned by their inputs, also if only one of them
has a label. If something else is above the input of your own field, return the
input with the getter `alignmentElement`. Set `static multiline = true` if it can
have several lines, then the first one counts.

To add your own field, extend `LabeledField` (or `Field`) and register it:

```ts
import { customField, getLibrary, LabeledField, type InputFieldDefinition } from '@formsey/core'
import { html } from 'lit'

@customField("my-rating")
export class RatingField extends LabeledField<InputFieldDefinition, string> {
  protected renderField() {
    return html`<input type="range" min="1" max="5" id=${this.controlId} .value=${this.value ?? "3"}
      @input=${this.inputted} @change=${this.changed}>`
  }
}

getLibrary("native").registerField("rating", "my-rating", "my-package/RatingField")
```

`customField` works like the `customElement` decorator of Lit but keeps an
element that has been registered before. The registry
([Registry.ts](packages/formsey-core/Registry.ts)) also holds icons
(`registerIcon`), layout formatters, translations and the editors used by the
form designer.

### Menus and sorting in your own fields

`openMenu` shows a menu next to an element or at the position of an event. It
resolves to the chosen item, or to `undefined`. The `contextmenu` event also comes
from the menu key, Shift+F10 and a long press on Android. It does not come from a long
press on an iPhone or iPad, nor on something that can be dragged, because a finger
that is held starts to drag it. Always offer a visible button as well.

```ts
import { openMenu } from '@formsey/fields-native'

element.addEventListener('contextmenu', async e => {
  e.preventDefault()
  const item = await openMenu([
    { name: 'copy', text: 'Copy', shortcut: 'Ctrl+C' },
    { separator: true },
    { name: 'remove', text: 'Remove' }
  ], e, { container: this })
  if (item?.name == 'remove') this.remove(entry)
})
```

The menu is added to the `container` and uses its theme. Without one it is added
next to the element, or for a position to the page or the modal dialog around the
target of the event. Within a modal dialog a `container` has to be a part of it.

`rowActions` of a `table` and `itemActions` of a `tree` are buttons that do not open
menus themselves. Open one when they are clicked:

```ts
form.addEventListener('click', async e => {
  if (e instanceof FieldClickEvent && e.detail.name == 'files.more') {
    const table = form.findField('files')
    const item = await openMenu(items, table.querySelector(':focus') ?? table)
    if (item) run(item.name, e.detail.value)
  }
})
```

A `Sorter` changes the order of entries by drag and drop. The options are
described in [Sorter.ts](packages/formsey-fields-native/Sorter.ts), the example
"Menus and dragging" of the playground uses all of them
([StepsField.ts](demo/src/StepsField.ts)):

- The field sets the attribute `dragged` on the entry `sorter.dragged` and styles
  it. The list has the attribute `sorting` meanwhile.
- The button of `sorter.handle(index, label)` can be used with the arrow keys. An
  own `handle` can't: offer the same in a menu that opens with a visible button.
- `offer()` takes the `detail` of a `drag` event and adds the item with `insert`
  if it is dropped on the list. An empty list needs a height. The page is not
  scrolled meanwhile, so the tree and the list both have to be visible. On a phone
  let users also add an item with a click, see `accept` of a `tree`.

## Notes for integrators

- **Lit 3.** All packages including the Material and Vaadin libraries use
  Lit 3. Applications share one copy, check with `npm ls lit`. Fields are
  written with TypeScript's legacy decorators (`experimentalDecorators`,
  `useDefineForClassFields: false`).
- **Browsers.** Popups use the Popover API and dialogs the `<dialog>` element:
  Chrome and Edge 123, Firefox 125, Safari 17.5 or newer.
- **Source code field.** Ace loads modes, themes and workers at runtime from
  `/ace`. Serve `node_modules/ace-builds/src-min-noconflict` under that path.
  The playground does this in [demo/vite.config.ts](demo/vite.config.ts).
- **Vaadin.** Vaadin components are unstyled until a theme is loaded. Import
  `@vaadin/vaadin-lumo-styles/lumo.css` in the page. The dark mode relies on
  the CSS function `light-dark()`, which build tools may replace for old
  browsers: set `build.cssTarget` in Vite like the playground does.

## Development

Requirements: Node.js 20.19+ or 22.12+ and npm 10 or newer.

```
npm install
npm start
```

This starts the playground at <http://localhost:5173>. It renders the example
forms in [demo/src/examples.ts](demo/src/examples.ts) straight from the
TypeScript sources of the packages, shows the live value and logs the events.
Edit any file under `packages/` and the page reloads. The link
"Material / Vaadin" opens a second page that renders a form with the two
alternative field libraries. "Fields" switches the library of the current
example.

| Command | What it does |
|---------|--------------|
| `npm start` | Starts the playground with hot reload |
| `npm test` | Runs the tests of all packages in headless Chrome (needs Chrome installed) |
| `npm run test:watch` | Same, re-running on change |
| `npm run typecheck` | Type checks packages, playground and tests without writing files |
| `npm run build:demo` | Production build of the playground into `demo/dist` |
| `npm run compile` | Compiles the packages in place (`.js` and `.d.ts` next to each `.ts`), as published to npm |
| `npm run rollup` | Compiles and creates the bundle `packages/formsey/esm/formsey.min.js` |
| `npm run clean` | Removes everything `compile` and `rollup` generated |
| `npm run link:components` | Uses a local checkout of the `@floreysoft/*` components, see below |

### Linked components

Formsey builds on the `@floreysoft/*` web components (icon, theme, splitter,
Ace editor, utilities), which are installed from npm. To work on both at once,
clone [floreysoft-components](https://github.com/floreysoft/floreysoft-components)
next to this repository, compile it there and run `npm run link:components`.
The components have to be compiled after every change. `npm install` brings
back the published versions.

### Publishing

Set the new version in every `package.json` including the dependencies between
the packages, update the [changelog](CHANGELOG.md), commit, then

```
npm run release
```

type checks, tests, builds and publishes every package whose version is not on
npm yet. It can be run again after a failure, packages that are already
published are skipped. npm requires two-factor authentication for publishing:
either confirm in the browser when npm asks, or pass a one-time password with
`npm run release -- --otp=123456`. `npm run release -- --dry-run` shows what
would be published.

The workflow [Publish](.github/workflows/publish.yml) does the same on GitHub,
without a password or token on any computer. It is started by hand and only
shows what would be published unless `dry-run` is `false`:

```
gh workflow run publish.yml -f version=0.7.2 -f dry-run=false
```

npm has to trust the workflow once for each package (package settings, "Trusted
publishing"): repository `floreysoft/formsey`, workflow `publish.yml`,
environment `npm`, allowed to run `npm publish`. A new package has to be
published by hand first. npm drops the setting if nothing is published with it
within two days.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Contributors

- [Daniel Florey](https://twitter.com/danielflorey)
- [Oliver Zeigermann](https://github.com/DJCordhose)

## License

MIT, see [LICENSE](LICENSE).
