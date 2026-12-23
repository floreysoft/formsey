# Changelog

## 0.7.1 (22 December 2026)

- `sourceCode` keeps the text while typing. The form was emptied by the events of
  the editor.
- `select` has the background of the other inputs (`--formsey-shade`) instead of
  the one of buttons.
- New variable `--formsey-input-font` for the text in inputs and dropdowns.
- The styled form is rendered once instead of twice when it is created.
- New field type `templateText`: a text input or text area that offers variables
  while typing and inserts them as `${name}`. The end of a variable is not
  underlined as an error, and elements with such inputs can be dragged without
  delay.
- New variables for the layout: `--formsey-label-padding`,
  `--formsey-label-opacity`, `--formsey-label-color-focus`,
  `--formsey-input-padding`, `--formsey-focus-shadow`,
  `--formsey-checkbox-size`, `--formsey-required-marker`,
  `--formsey-help-text-order` and `--formsey-help-text-opacity`. The defaults look
  like before.
- `--formsey-border-focus` is used by the native fields. Themes could set it
  before, but it had no effect.
- The size of `--formsey-help-font` is respected.
- Styles for the layout field of the designer when it is shown as a pill.
- `repeatingSection`: the entries can be ordered by default, `sortable: false`
  switches it off. A dragged entry follows the pointer while the others make
  room, also on touch screens. The buttons are centered on the line, the handle
  does not cover the fields anymore. Entries are added, removed and moved with
  short transitions, unless the user prefers reduced motion.
- Subtle transitions for all native fields: borders under the mouse and with the
  focus, checkmarks, switches, tabs, sliders and colors, popups and dialogs that
  open, errors that appear, and sections that change their height. Users who
  prefer reduced motion get none of them. The focused input has an inner line
  now, `--formsey-focus-shadow: none` brings back the look without it. New
  variable `--formsey-border-hover`.
- Errors are shown by the control itself: a border and a light tint in the color
  of the error, together with the label and the message. The box behind the whole
  field is gone. `--formsey-error-background` is the tint of the control now.
- New field type `resultList`: records from a server that are loaded while the user
  scrolls, with search, selection, group headings and buttons in each row. The
  application provides the records with `registerDataSource`, so the field works
  with any server.
- New field type `tree`: nested items like folders, of which one can be selected.
  Children are loaded from a data source when their parent is opened.
- New field type `pages`: forms that are shown one after the other, like a wizard,
  with buttons to go back and on and the progress as dots or labels. A page has to
  be valid before the user can go on.
- Date and time fields: the icon and the selected part have the colors of the
  theme, and the picker of the browser is dark if the form is dark.

## 0.7.0 (22 December 2026)

- New field types: `duration` (hours, minutes, seconds), `timer` (a stopwatch),
  `scale` (a rating), `grid` (the same choice for several rows) and `iframe`
  (another page).
- `upload` fields with an `uploadUrl` send the files to a server. The value
  contains the `key` returned by the server instead of the content. Progress is
  shown, uploads can be cancelled, and the form is invalid until all files have
  arrived.

## 0.6.0 (22 December 2026)

All packages have the same version and are licensed under MIT.

### Breaking changes

- All packages use Lit 3.3. The Material library is based on `@material/web`
  instead of the discontinued `@material/mwc-*` components, so there is only one
  copy of Lit.
- The packages are ES modules with `exports`. Internal files outside of the
  package root cannot be imported anymore.
- The CDN bundles of the single packages are gone. `formsey/esm/formsey.min.js`
  contains all native fields and Lit.
- The field type `creditCard` has been removed: card data does not belong into
  the value of a form. Use the form of a payment provider.
- `reportValidity()` and `checkValidity()` return `false` if any nested field is
  invalid. `reportValidity()` moves the focus to the first invalid field.
- Forms fire `submit` when they are valid and `reset` after a reset. Without an
  `action` nothing is sent and the page is not reloaded.
- `findField(path)` returns the field with that name instead of an unnamed
  field inside of it.
- Material themes are set with `settings.theme = { selected, custom }`, themes of
  the Vaadin library with `settings.theme`, `light` and `dark`.

### Improvements

- Labels, help texts and errors of all fields are connected with their controls,
  and every field can be used with the keyboard.
- Popups use the Popover API and dialogs the `<dialog>` element, so they are
  neither clipped nor covered. They close on Escape and give the focus back.
- Forms look complete without theme settings.
- Fields without a name do not show the value of the whole form, and fields that
  are missing in an "areas" layout do not cover each other.
- The texts of Formsey are available in English and German.
- `migrateDefinition()` upgrades definitions of older versions.
- `@formsey/core` contains `AI-GUIDE.md`, a guide to all field types for AI agents
  that create forms.
- Markdown is sanitized. YouTube videos are embedded without cookies.

### Development

- npm workspaces without lerna, TypeScript 7.
- More than 500 tests in a real browser, including an accessibility check for
  every field, and a workflow for GitHub Actions.
