# Changelog

## 0.7.28

- `optionalSection` and `selectableSection`: the control and the fields no longer get squeezed or stretched while the height of the
  section changes.
- `selectableSection`: a first selection with neither a value nor a label, e.g. one that was just added while a form is designed,
  let the page hang.

## 0.7.27

- A field that shows the `default` of its definition now follows when the definition gets another one, e.g. while a form is
  designed. Before, it kept the first one. Values of the user or the application stay as they are.
- `table` and `repeatingSection`: the button to remove a row or an entry has an x (the icon "Cancel") instead of a minus.
- `table`: the button to remove a row was cut off at the right if the columns needed more room than there was. It now stays at the
  right edge while the other columns are scrolled, and is no longer cut off while the mouse is over it.
- `table`: the number of selected rows at the box of the header was cut off at the top, and long numbers covered the name of the
  first column.

## 0.7.26

- `table` and `picker`: a column of the layout can have `wrap`, which breaks its long texts. It comes before the `wrap` of its
  `label`, which still works.
- Popups: a click on an anchor within another shadow root no longer closes the popup before the anchor gets the click.
- `table`: columns of the type `datetime` show the date and the time as people read them, before it was the stored text.

## 0.7.25

- Vaadin: `switch` is the switch of Vaadin (`@vaadin/switch`), before it was a checkbox.
- Vaadin: `currency`, `locale` and `timezone` are dropdowns with search of Vaadin, before they were the native ones.

## 0.7.24

- `checkboxes` with `selectAll`: the gap after "Select all" is `--formsey-space-wide`, the ones between the options are `--formsey-space-narrow`.
- Material and Vaadin: custom properties of Formsey in the settings, e.g. `--formsey-border-radius`, `--formsey-font` or
  `--formsey-error-layout`, were overridden by the defaults of these libraries.
- `panel`: its corners are round (`--formsey-border-radius`) unless the `border` of its layout is `sharp`, before it had to be
  `soft`. The halves of a split panel stay as they are.
- `panel`: the header on a background that is almost gray is no longer pink.
- `switch`: switched off it is a stronger gray, a tint of `--formsey-color` instead of `--formsey-surface`.
- Material: the upper corners of filled fields follow `--formsey-border-radius`.

## 0.7.23

- `panel`: if its layout has a `backgroundColor`, the header is a stronger shade of this color instead of `--formsey-surface`.

## 0.7.22

- `repeatingSection` and `table`: `addText` is a text next to the plus that adds an entry or a row, e.g. "Add button".
- `repeatingSection`: the line that connects the entries ends at the plus.

## 0.7.21

- `responsivePanel`: its headers and tabs are a tint of the accent color that lets the background of the form through. The
  open tab looks like a part of its panel, the icons have the accent color.

## 0.7.20

- `horizontalSplitPanel` and `verticalSplitPanel` show a thin line between their panels, like resizable columns, and
  their fields keep a distance to it.

## 0.7.19

- New field type `imageUpload`: an area to pick, drop, paste, replace and remove a single picture, which is shown there.
  The value is the address of the picture, a data URL or, with `uploadUrl` and `keyUrl`, the one of the uploaded file.
- `signature`: the user signs on a sheet of paper in the middle of the field, which is as wide as there is room.
  `width` and `height` are the size of the paper, by default `480px` and `160px`. The paper is white and the pen black in
  dark forms and in Material and Vaadin as well. If you set `--formsey-signature-pen-color`, use a dark color. The value
  still contains nothing but what has been drawn.
- `popupSection` has the attribute `filled` if something has been entered in its popup, for styles that show it while the
  popup is closed.

## 0.7.18

- The handle between resizable columns is a thin line as high as the fields. With the layout `areas` it does not cross
  fields that span both columns.
- Vaadin: `multipleChoice` shows the icons and descriptions of its options.
- Choices next to other fields are aligned by the label of their first option, no matter if it has a description.
- The demo has examples for all types of fields.

## 0.7.17

- Fields next to each other are aligned by their inputs, no matter whether they have a label or a help text, whether a
  label wraps and what else is above the input, e.g. the units of a `duration` or the numbers of a `scale`. Buttons are
  aligned in the same way. This applies to the layouts `columns`, `areas` and `flex`, except for fields placed at the
  bottom of a row. Fields of your own tell with `alignmentElement` what their input is.
- `currency`, `timezone` and `locale` have the same frame of the focus, colors of an error and cut off text as `select`,
  in all libraries.
- Vaadin: all fields look the same in every state (mouse over, focus, error, disabled, read-only), no matter if they are
  components of Vaadin or fields of the native library. This includes labels, help texts, messages and popups. Messages of
  errors are in lines of their own.
- Material: the message of an error takes the place of the help text in all fields.
- Vaadin: `range`, `time`, `datetime` and `select` use the components of Vaadin. The fields of the native library have
  the same labels and boxes as those of Vaadin. The frame of the focus and the marker of required fields are not cut off
  anymore. `list` falls back to the native list for icons, groups, descriptions
  and a `source`.
- `form.library` can be replaced at any time. The new fields keep the value, the errors, the defaults the user has
  cleared and the selected tab or page.
- Material: `select` and `range` use the components of Material. Numbers show `prefix` and `suffix`, checkboxes and
  choices their icons.
- Material: a new style sheet in the look of Material 3 for all fields that come from the native library, such as
  buttons, tabs, tables, trees, pickers, menus and dialogs.
- Material: `list` falls back to the native list for what the menu of Material cannot do, e.g. `multiselect` and search.
- Material and Vaadin: without an own `theme` the setting `mode` of the native library applies, also `auto`.
- The list in the popup of `select` and `icon` is always the native one. With Material a second menu opened in the popup.

## 0.7.16

- `button` with `confirm: "click"`: the question is shown in a bubble next to the button. The button keeps its text and
  its size, and blinks more clearly.

## 0.7.15

- `popupSection`: a click on something in the popup that cannot have the focus, e.g. on a checkbox or a text, no longer
  closes the popup if something around the form can have the focus.
- Popups keep a distance of 8 pixels to the edges of the window, unless their field is closer to them.
- `button`: an error that is longer than the button no longer makes the button wider.

## 0.7.14

- Scrollbars are visible again if `--formsey-surface` has the color of the background.
- New settings for the look of scrollbars, see the table in the README.

## 0.7.13

- New settings `--formsey-selected-background` and `--formsey-selected-color` for the selected rows of a `table`
  and the selected entry of a `tree`.

## 0.7.12

- `tree`: with `singleOpen` opening an item closes the others of the same level.

## 0.7.11

- `table` and `tree`: the frame of the row with the focus is only there for the keyboard. After a click
  the color of the selected row is enough.
- `table` with rows to select: `--formsey-table-bleed` does not apply, it would cut off the sides of the
  selected row.
- New settings `--formsey-table-selected-shadow`, `--formsey-tree-padding` and `--formsey-tree-node-radius`.

## 0.7.10

- New settings for the look of buttons, the main button, dialogs, popups, menus, groups of a
  `table` and `markdown`, see the table in the README. Without them everything looks as before.
- `dialogSection`: no frame around the whole page anymore when the dialog itself has the focus.
- `label`: a word that is longer than the line is broken instead of being cut off.

## 0.7.9

- `table` with `edit`: a column without a width in numbers is at least as wide as the longest
  word of its name. Since 0.7.8 the names of narrow columns were broken into letters.

## 0.7.8

- `table`: each `searchable` column has its own icon in front of its name. The search field
  opens on top of the name, in the same line, so that nothing moves. The icon, the button
  in the field and Escape close it and only remove the text of this column. Before that, one
  icon at the right opened a second line with the fields of all columns. In narrow columns
  the field covers the columns beside it, but never ends outside of the table.
- `table` with `search`: without `searchable` columns the icon is in front of the first name.
  Its field still searches all columns.
- `table`: the search fields are the native ones in every library. The others are too large for the
  header.
- `table`: the last column is only there if the rows have buttons.
- `table`: the name of a column is cut if it is too long and does not lie on other columns anymore.
- `table`: the header does not become higher anymore if a name or a box in it has the focus.
- `table`: the text of a column that is not shown anymore does not hide records.
- New message `formsey.closeSearch`.
- For style sheets and tests: `.fs-search` is within the `.cell` of its column, and so is
  `.filters`, once for each open field. `.filters` is not a line with cells anymore,
  `.filters .all` is gone. The button in it is `.fs-close`.
- `Sorter`: a dragged entry stays at the pointer when the user turns the wheel, and the
  others make room including the gap between them. The focus stays where it is after a
  drop. If the list is removed meanwhile, nothing is moved, and it can be sorted again when
  it comes back. `offer` refuses a position where something else lies above the list.
- Dragging does not select a text in a shadow root anymore. Of two sortable lists within
  each other only the inner one moves, and Ctrl with a click on a Mac only opens the menu.
- Popups and menus stay within the window if their element is higher than the window, and
  close when their element is removed.
- `button`: a menu whose `items` function fails is not announced as open.

## 0.7.7

- `upload`: the icon at the end, the text and the picked files keep the same distance to the
  border as the text of other fields (`--formsey-input-padding`).

## 0.7.6 (25 December 2026)

- Native fields: the message of an error is a small pill below the control now. It lies on
  top of what comes next, so that the layout does not change when errors appear. Where
  there is no room below, e.g. for the last field of a scrolled area, it is above the
  control beside the label, and only without enough room there it gets a line of its own.
  The whole text is always visible: it has several lines if it is long, and in a small
  field the pill is wider than the field. If the next field has a message as well, it ends
  there until the user is in the field or the mouse is over it. A message fades out as long
  as it lies on the focused field. Buttons still show what went wrong in a line of its own.
- `table`: a cell with an error only has a red frame. Its message appears while the mouse
  is over the cell or the user is in it, unless a list or menu is open. It lies on top of
  everything and is not cut off by a scrolled table. Screen readers announce the messages
  of all cells as before.
- New variable `--formsey-error-layout`: `line` brings back the messages in lines of their
  own exactly as before, e.g. `spacing: { "--formsey-error-layout": "line" }`. The default
  is `pill`. It works in the settings and in the style sheet of the page.
- New variables for the look of the pill: `--formsey-error-pill-color`,
  `--formsey-error-pill-background`, `--formsey-error-pill-border`,
  `--formsey-error-pill-radius`, `--formsey-error-pill-padding`,
  `--formsey-error-pill-shadow`, `--formsey-error-pill-font` and
  `--formsey-error-pill-gap`.
- The error of a `dialogSection` or `popupSection` itself is shown once, not twice.
- The mark of a tab with errors does not make the tab wider, except with `line`.
- `pages`: with `cancelPosition: "end"` the button to cancel is the last one on the right and
  the dots are on the left.
- `button` and `link`: `theme: "success"`, e.g. for a button that shows for a moment that its
  action has worked.
- `button` and `link`: `busy: true` shows that the action is still going on, for applications
  that change the definition instead of using `waitUntil`. Other than with `disabled` the
  button keeps the focus.
- `table`: with `badgePosition: "description"` the badge of a column is below the text, in front
  of the description.

## 0.7.5 (25 December 2026)

- New field type `link`: text that can be clicked. It does the same as a `button`, but
  looks like a link. New variables `--formsey-link-color`, `--formsey-link-font` and
  `--formsey-link-decoration`.
- `table`: the look can be changed with `--formsey-table-border`, `--formsey-table-line`,
  `--formsey-table-header-background`, `--formsey-table-header-font`,
  `--formsey-table-cell-padding` and `--formsey-table-row-gap`.
- `table`: closing the search with Escape shows all rows again. The filter came back.
- `repeatingSection`: the `separator` is in the middle between two entries.
- `upload`: choosing a file does not remove the values of the other fields anymore.
  Native events that no field has handled, e.g. of an input in a `template`, never
  change the value of the form. Nor do events without a name of other components in it.
- `table`: long tables are drawn much faster. With buttons in each row the time grew with
  the square of the number of rows, also when a row was selected. So did the time to drop
  a row that had been dragged.
- `table`: with `followEnd` the last row stays visible when rows are added, e.g. for a log,
  unless the user has scrolled up.
- `table`: with `selectOnFocus: false` the arrow keys only move the focus. A click, Enter
  or the space bar chooses a row and fires the click event `accept` each time.
- `table`: `rowTheme` of the layout is the path of the theme of a row (`muted`, `success`,
  `warning`, `danger`), `color` of a column the path of the color of its icon. Pictures get
  a ring in this color.
- `label`: `wrap: "lines"` keeps the line breaks of the text, also in a `table`.
- `progress`: `theme` is the color of the bar. `label` has the `theme` `success` as well.
  New variable `--formsey-success-color`.
- `tree`: the `color` of an item is ignored if it is anything else than a color.
- `button`: with `buttonType: "menu"` it opens a menu with its `items`. The new function
  `openMenu` opens one anywhere, e.g. for a right click.
- `tree`: with `draggable` items can be dragged out of the tree, which fires the new event
  `drag`. `itemActions` are buttons at the end of an item.
- `Sorter`, which sorts entries by drag and drop, is exported for own fields. New options:
  own handles, positions that are not allowed, entries from outside and scrolling.
- The second click of a double click does not reach what has just appeared in a popup or
  what is below a popup that has just been closed. This applies to all popups now, also
  to those of a `popupSection` without `dropdown`. The option `ignoreDoubleClick` of
  `PopupController` has no effect anymore.
- A popup closes instead of moving into the corner of the window if its element has been
  removed.
- For TypeScript: `theme` of a `label` can also be `success`, and `wrap` `lines`. An item
  of a `tree` has the properties `draggable` and `itemActions`.

## 0.7.4 (25 December 2026)

- `popupSection`: with `dropdown` the trigger looks like a `select`, and the popup is as
  wide as the trigger. A double click on something that closes the popup does not reach
  what is below. `maxHeight` limits the height of the popup.
- `tree`: with `selectOnFocus: false` the arrow keys only move the focus. A click or
  Enter fires the click event `accept`, e.g. to close a popup.
- `tree`: items with `children` and `more` load the other children from the source.
- The form of a `popupSection` can be scrolled if there is not enough room for it. It was
  cut off.
- A popup keeps its scroll position when its size changes.
- `tree`: the focus stays in the tree after "Try again".

## 0.7.3 (24 December 2026)

- The built-in texts are also available in Spanish, French and Portuguese.
- `markdown` shows the HTML element `b` in bold.
- The values of a section hidden by a rule are not replaced by the defaults of its
  fields anymore if the section is within another one.
- `text` is as high as three lines again. The height of inputs also applied to it.
- The help text is still shown if a field has an error.
- The errors of inputs can be translated: `formsey.validity` in the registered
  messages replaces the texts of the browser, which are in its own language.
- `select` and `list` find an option by its first letters, like the lists of the
  browser.
- `multipleChoice` and `checkboxes`: the text for "Other" can be entered at once,
  which selects "Other".
- Long texts are not cut off anymore: next to checkboxes and switches, in the
  options of lists, and the labels of `grid`. The marker of required fields
  follows the last word of a label.
- `table`: the inputs have a minimum width, the table is scrolled on narrow
  screens.
- A popup closes when its field is scrolled out of view, also within a table.
- Forms within sections, tabs, panels and popups do not cause the error "ResizeObserver
  loop" of the browser anymore when they are shown for the first time.
- `iframe` shows `data:` addresses. They can't access the page of the form.
- New variable `--formsey-checkbox-border` for the border of checkboxes and radio
  buttons.
- New variable `--formsey-button-padding` for buttons with a text and for tabs.
- `image` has a `height`. The image fills the area.
- `images` with a column for each image are shown in one row, not in two.
- The help text of a checkbox without a label is always below the checkbox.

## 0.7.2 (23 December 2026)

- First release published from GitHub. The packages are the same as in 0.7.1.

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
- `table` has two modes: `edit` (the default) for entering records and `readonly`
  for displaying and picking them. Both can sort, search, group and select rows,
  have buttons in each row, and show one page at a time or load more while the
  user scrolls.
- `table`: records come from the value, from `items` in the definition or from a
  server. The application provides the latter with `registerDataSource`, so the
  field works with any server.
- `table`: rows can be added and removed with `addRows`, limited by `min` and
  `max`, and moved by dragging or with the arrow keys (`sortable: false` switches
  it off). `required` asks for at least one row.
- `table`: new header that stays visible, marks the sorted column and shows how
  many rows are selected. The search fields appear with a click on the icon there.
  Columns can show an icon, a badge and a description. Without a layout every
  field gets a column.
- The button for the first page of a `table` does not have the icon of the timer
  anymore. The icon of the timer is registered as `Play`.
- `selectableSection` without a name: the values of the first selection are kept if
  the value does not contain a selection yet, and those of the previous selection
  are removed at once, also within forms with a name.
- **Breaking:** the value of a `table` only contains the records and the
  selection: `data`, `changes`, `removed` and `selections`. Search, sorting and
  page are not part of it anymore. The `dataSource` mode is gone, use `source`.
  `key` is `id` by default. A table is as wide as the form, `fill: "shrink"`
  brings back the narrow one.
- New field type `tree`: nested items like folders, of which one can be selected.
  Children are loaded from a data source when their parent is opened.
- New field type `picker`: shows the name and icon of the picked record and opens a
  dialog to pick another one from a table, optionally with a tree of folders. The
  value is the key, data sources are asked for the names of stored keys with
  `keys`. More buttons can be added to the dialog, and
  `dialogLayout` arranges folders and records for each size.
- Layouts `columns` and `areas`: with `resizable: true` the user can change the width
  of the columns by dragging the space between them or with the arrow keys. The
  fields keep their state when another size of the form has another layout.
- `range` is as wide as the other inputs and its outline is aligned with theirs. It
  had a fixed width and was cut off in narrow columns.
- `color`: the dot is in the middle of the input.
- `checkbox`: `indeterminate` is shown as a line. It looked like an empty box.
- `checkboxes` and `list` with `multiselect`: `selectAll` adds a checkbox for all
  options. In a list it selects the options that have been found.
- `list`, `select` and `combobox`: options with a `group` get a heading.
- `helpTextFormat: "html"` shows links and simple formatting in help texts.
  Everything else is removed, links open in a new tab.
- `iframe`: `height: "auto"` makes it as high as its content, if the page is on the
  same server.
- `optionalSection`: `off` is another form that is shown while the section is off.
- `selectableSection`: `preselect: false` starts without a selection, `keepValues`
  keeps the values of the other selections.
- `table` and `picker`: `selection` of an action is the number of selected records it
  needs, e.g. `">1"` or `"1-3"`.
- `dialogSection`: actions with `closes: false` keep the dialog open.
- `button`: with `confirm: "click"` the button itself asks for confirmation. After the
  first click it blinks in red, the second one starts the action. Without a second
  click it goes back after five seconds, on Escape or when it loses the focus.
  `confirm: true` still asks in a popup. New variable `--formsey-confirm-color`.
- Click events have `waitUntil(promise)` for applications that need time, e.g. for a
  request. The button shows that it is busy, a dialog stays open and closes
  afterwards, `pages` go on afterwards. If the promise is rejected the entries are
  kept and the reason is shown, `InvalidErrors` at the fields. The user can cancel,
  then `signal` of the event is aborted.
- `select`, `list` and `combobox`: options from a data source with `source` and
  `parameters`, with progress, error and another attempt. More options are loaded
  while scrolling and searched by the server. `reload()` asks for them again.
- Enter in a dialog is a click on its main button, so the button asks for
  confirmation as well.
- A dialog that is opened again right after it was closed does not close itself
  anymore.
- New icon `Delete`, and styles for buttons within an input.
- `sourceCode` and `templateText` with several lines: `fullscreen` shows a button
  that enlarges the editor to the whole window, also from within a dialog. New
  icons `Full screen` and `Exit full screen`.
- `templateText` within a dialog: the variables that are offered are not behind
  the dialog anymore.
- `pages`: `header` shows the title of the current page as a bar, `height` keeps
  the buttons in place while the page is scrolled, `cancel` adds a button on the
  left. The button to go back is next to the one to go on, both have an icon.
- `button`: `iconPosition: "end"` shows the icon after the text. New icons `Back`
  and `Forward`.
- New field type `pages`: forms that are shown one after the other, like a wizard,
  with buttons to go back and on and the progress as dots or labels. A page has to
  be valid before the user can go on. Pages with a rule in `visible` are skipped
  depending on the answers.
- New field type `progress`: shows the value as a bar, with percent or a count like
  `3 of 10` next to it. Without a value it shows that something is going on. The bar of
  `upload` looks the same.
- `button` and `label`: the `theme` `warning` or `danger` is for actions with
  consequences and the text that explains them. New variable
  `--formsey-warning-color`, `danger` has the color `--formsey-confirm-color`.
- Text and number fields: `prefix` and `suffix` are fixed texts within the input that
  are not part of the value.
- `image` with a `name` shows the image whose address is the value.
- `checkboxes` and `multipleChoice`: options can have a `description` and an `icon`.
- `repeatingSection`: `separator` is a text between the entries, e.g. `or`. With
  `disabled` or `readonly` entries cannot be added, removed or moved anymore.
- Fields that depend on others: `visible` of a field is a rule like
  `{ "field": "method", "is": ["POST", "PUT"] }`. `required`, `disabled` and `readonly`
  can be rules as well, and options have `visible`. The value of a hidden field is not
  part of the value of the form and comes back if the field is shown again, also within
  sections and rows. Rules are
  data, not code. See "Fields that depend on others" in the guide.
- Date and time fields: the icon and the selected part have the colors of the
  theme, and the picker of the browser is dark if the form is dark.
- New field type `icon` in the new package `@formsey/fields-icon`: a popup to pick
  one of more than 5,000 outline icons of Tabler, with a search, groups and the
  icons used recently. The value contains the name and the drawing.
- The `icon` of a definition can be the value of such a field, not only the name
  of a registered icon.
- The built-in icons are redrawn as outlines in the style of Tabler. Applications
  draw their own in the same style with `drawIcon(path)`.
- `repeatingSection` and `table`: with a single field `plainValues` stores a list of its
  values (`["Ada"]`) instead of objects (`[{ "name": "Ada" }]`).
- `sourceCode` and `templateText` show numbers as text.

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
