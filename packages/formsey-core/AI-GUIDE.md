# Creating Formsey forms: guide for AI agents

You write a form as one JSON object, the **definition**. Formsey renders it and
keeps the answers in a second JSON object, the **value**. Read "Rules" and
"Choosing a field type" first. Look up the reference below only for the types
you use.

Every JSON example in this file is rendered by the tests of Formsey, so you can
copy from it.

## Minimal form

```json
{
  "definition": {
    "type": "form",
    "layout": {
      "xs": { "formatter": "columns", "columns": [1], "gaps": "narrow", "padding": "wide" },
      "m": { "formatter": "columns", "columns": [1, 1], "gaps": "wide", "padding": "wide" }
    },
    "fields": [
      { "type": "string", "name": "firstName", "label": "First name", "required": true, "autocomplete": "given-name" },
      { "type": "string", "name": "lastName", "label": "Last name", "required": true, "autocomplete": "family-name" },
      { "type": "email", "name": "email", "label": "Email", "required": true, "helpText": "We only use it to answer you" },
      { "type": "select", "name": "topic", "label": "Topic", "options": [
        { "label": "Sales", "value": "sales" },
        { "label": "Support", "value": "support" }
      ] },
      { "type": "button", "text": "Send", "buttonType": "submit", "theme": "primary" }
    ]
  },
  "value": { "firstName": "Ada", "lastName": "Lovelace", "email": "ada@example.com", "topic": "sales" }
}
```

In a page:

```html
<formsey-form></formsey-form>
<script type="module">
  import '@formsey/fields-native'           // registers the field types
  import '@formsey/fields-native-extended'  // only for markdown, sourceCode, templateText, signature
  import '@formsey/fields-icon'             // only for icon
  import '@formsey/fields-compound'         // only for name, address

  const form = document.querySelector('formsey-form')
  form.definition = definition
  form.value = value                        // optional: initial answers
  form.addEventListener('submit', e => send(e.detail.value)) // only fires if the form is valid
</script>
```

## Rules

1. The root is `{ "type": "form", "fields": [...] }`. Every field needs a `type`.
2. Give every field whose answer matters a **`name`**. Without a name there is
   no value. Names are unique within their form. Use letters, digits and `_`
   only: `.`, `[` and `]` are part of paths.
3. Give every input a `label`. Use `ariaLabel` if it must not be visible.
4. Use only the types and properties listed here. Unknown properties are ignored
   without a message and an unknown type renders nothing.
5. Properties belong directly to the field: `{ "type": "number", "min": 0 }`.
   There is no `props`, `config` or `validation` object.
6. `options` are always objects: `{ "label": "Red", "value": "red" }`. Values are
   strings. Keep them stable, they end up in the stored answers.
7. A container **with** a `name` creates a nested object in the value. A container
   **without** a name only groups: its fields belong to the enclosing form.
8. Use `default` in the definition for a preselected answer, and `form.value` to
   load existing answers. Do not use both for the same field.
9. End a form with a button of `"buttonType": "submit"`. Other buttons only fire
   `click` events.
10. To show fields depending on an answer use `optionalSection` (yes/no) or
    `selectableSection` (one of several) if they are right below the choice, and
    `visible` otherwise, see "Fields that depend on others". There are no calculated values.
11. Do not ask for card numbers or security codes. Use the form of a payment provider.
12. Definitions are plain JSON. Do not put HTML into labels or texts, it is shown as
    text. Use a `markdown` field for formatted text.

## Choosing a field type

| You need | Use |
|----------|-----|
| One line of text | `string` |
| Several lines of text | `text` |
| Email, phone number, web address | `email`, `phone`, `url` |
| A number / an approximate number | `number` / `range` |
| A number with a unit, e.g. `12px` | `numberUnit` |
| Date, time, both | `date`, `time`, `datetime` |
| How long something takes | `duration`, or `timer` to measure it while the form is open |
| A rating, e.g. from 1 to 5 | `scale` |
| The same choice for several rows | `grid` |
| Yes or no; consent | `checkbox` |
| A setting that is on or off | `switch` |
| One of 2 to 5 options | `multipleChoice` |
| One of 2 to 4 short options, compact | `toggle` |
| One of 6 or more options | `select` (`searchThreshold` adds a search box) |
| One option or a text of the user's own | `combobox`, or `multipleChoice` with `other` |
| Several of up to about 8 options | `checkboxes` |
| Several of many options | `list` with `multiselect` |
| A choice between pictures | `images` |
| An icon out of thousands, e.g. for a button or a category | `icon` |
| Files | `upload` |
| A single picture that is shown in the form, e.g. a logo or a photo of a person | `imageUpload` |
| A signature | `signature` |
| Name of a person, postal address | `name`, `address` |
| Fields only if a box is checked | `optionalSection` |
| Different fields depending on a choice | `selectableSection` |
| A field that depends on an answer elsewhere in the form | `visible` of the field |
| The same fields several times | `repeatingSection` |
| Entering or editing records in rows and columns | `table` |
| Selecting from records of a server, or a list with buttons in each row | `table` with `"mode": "readonly"` |
| Selecting one of many records in a dialog, e.g. a file in a folder | `picker` |
| Selecting a folder or another item of a hierarchy | `tree` |
| A heading, explanation, picture, video, other page | `title`, `markdown`, `image`, `youtube`, `iframe` |
| A long form in parts | `tabs`, or `title` fields between the parts |
| Step by step, like a wizard | `pages` |

## Properties of all fields

| Property | Meaning |
|----------|---------|
| `type` | The field type |
| `name` | Key of the answer in the value |
| `label` | Shown above the field |
| `helpText` | Shown below the field |
| `helpTextFormat` | `"html"` shows links and simple formatting (`<a>`, `<b>`, `<i>`, `<br>`, lists) in `helpText`, everything else is removed. Without it `helpText` is plain text |
| `ariaLabel` | Name for screen readers if there is no `label` |
| `default` | Initial value, in the format of the value of the field |
| `visible` | A rule that shows the field depending on others, see below |

Fields for input also have:

| Property | Meaning |
|----------|---------|
| `required` | Must be answered. A required `checkbox` or `switch` must be on. |
| `disabled` | Cannot be used and is not validated |
| `readonly` | Shows the value but does not let the user change it |
| `customValidity` | Replaces the error message |
| `autofocus` | Gets the focus when the form appears |
| `autocomplete` | HTML token for autofill: `given-name`, `email`, `tel`, `postal-code`, `off`, ... |

### Fields that depend on others

`visible` of every field and of every entry of `options` can be a rule. `required`,
`disabled` and `readonly` are `true`, `false` or a rule. Rules are JSON, never code:

```json
{
  "definition": { "type": "form", "fields": [
    { "type": "select", "name": "method", "label": "Method", "options": [{ "label": "GET", "value": "GET" }, { "label": "POST", "value": "POST" }, { "label": "PUT", "value": "PUT" }] },
    { "type": "text", "name": "body", "label": "Body",
      "visible": { "field": "method", "is": ["POST", "PUT"] },
      "required": { "field": "method", "is": "POST" } },
    { "type": "select", "name": "format", "label": "Format", "options": [
      { "label": "Text", "value": "text" },
      { "label": "JSON", "value": "json", "visible": { "field": "method", "isNot": "GET" } }
    ] },
    { "type": "number", "name": "attempts", "label": "Attempts" },
    { "type": "email", "name": "report", "label": "Report failures to",
      "visible": { "all": [{ "field": "attempts", "atLeast": 2 }, { "any": [{ "field": "method", "is": "PUT" }, { "field": "body", "empty": false }] }] } }
  ] },
  "value": { "method": "POST", "body": "{}", "format": "json", "attempts": 3, "report": "admin@example.com" }
}
```

| Condition | True if the value of `field` |
|-----------|------------------------------|
| `is`, `isNot` | is (not) this value, or one of a list. `false` also stands for a checkbox nobody has clicked |
| `contains` | is a text with this part, or a selection of several with this value |
| `startsWith`, `endsWith` | is a text that begins or ends like this |
| `above`, `atLeast`, `below`, `atMost` | is a greater or smaller number, date or time. Not true if it is empty |
| `empty` | `true`: nothing has been entered, `false`: something has |

- Several conditions in one rule all have to be true. `all` and `any` combine rules.
- `field` is the name of a field in the same form, section or row. If there is none, those
  around it are searched. `address.city` is a field of a section.
- A hidden field is not validated and its answer is not part of `form.value`. It comes back
  if the field is shown again. A hidden option that was selected is no longer selected.
- Rules cannot calculate or compare two fields. Tabs and the selections of a
  `selectableSection` have no `visible`, but the fields within them do.
- The entries of `pages` can have `visible`. A hidden page is skipped, e.g. a page
  `address` with `"visible": { "field": "start.delivery", "is": "post" }` if the page
  `start` has the field `delivery`. The first page should always be visible.
- In a `table` a rule applies to the cell, the column stays.

## Reference: input

| Type | Value | Own properties |
|------|-------|----------------|
| `string` | `"text"` | `placeholder`, `pattern` (regular expression for the whole text), `minlength`, `maxlength`, `autoselect` (select the text on focus), `prefix` and `suffix` (fixed text within the input that is not part of the value, like `https://example.com/`) |
| `text` | `"text with\nline breaks"` | like `string`, without `pattern` |
| `email` | `"ada@example.com"` | like `string` |
| `phone` | `"+49 30 1234"` | like `string`. The format is not checked, use `pattern` |
| `url` | `"https://example.com"` | like `string`. Must include `https://` |
| `password` | `"text"` | like `string` |
| `search` | `"text"` | like `string` |
| `number` | `3.5` (a number) | `min`, `max`, `step`. Whole numbers only unless `step` is e.g. `0.01` |
| `range` | `40` (a number) | `min` (default 0), `max` (default 100), `step`. A slider |
| `numberUnit` | `"12px"` (a string) | `buttons`: the units, `[{ "name": "px", "text": "px" }]`; `min`, `max`, `step` |
| `date` | `"2026-12-24"` | `min`, `max` in the same format |
| `time` | `"18:30"` | `min`, `max` |
| `datetime` | `"2026-12-24T18:30"` (local time) | `min`, `max` |
| `duration` | `"01:30:00"` (hours, minutes, seconds) | |
| `timer` | `{ "start": "2026-12-24T17:30:00.000Z", "duration": "01:30:00" }` | `autostart`, `editable` (the user can enter the time), `roundBy` in seconds (`900` for quarters of an hour), `round` (`"closest"`, `"up"`, `"down"`) |
| `month` | `"2026-12"` | `min`, `max` |
| `week` | `"2026-W52"` | `min`, `max` |
| `color` | `"#d97706"` | |
| `icon` | `{ "name": "mail", "path": "M3 7..." }`: `path` is the drawing, an SVG path of 24 x 24 units | `placeholder`. The value can be used as `icon` of any definition |
| `upload` | `[{ "name", "type", "size", "data" }]`, `data` is a data URL | `accept` (a list, `[".pdf", "image/*"]`), `maxSize` in bytes, `multiple`, `maxFiles`. Always set `maxSize`: the files are part of the value. With `uploadUrl` the files are sent to that server and the value contains `key` instead of `data`. Only set `uploadUrl` if you have been given a URL for uploads |
| `imageUpload` | the address of the picture as text, without `uploadUrl` a data URL | `width`, `height` (CSS sizes, default as wide as the field and `"160px"`), `fit` (`"cover"` fills the area, `"contain"` shows the whole picture), `maxSize` in bytes, `accept` (default `["image/*"]`), `placeholder` (address of a picture shown dimly while there is none), `clearable: false` hides the button to remove it. Always set `maxSize`. With `uploadUrl` the picture is sent to that server and `keyUrl` makes the address of its answer, `"https://host/bucket/{key}"`. Only set them if you have been given these URLs |
| `hidden` | its `default` | Not visible. Passes a fixed value along |
| `sourceCode` | `"text"` | `mode` (`json`, `javascript`, `html`, ...), `gutter` (line numbers), `height` in pixels, `fullscreen` (button to enlarge it to the window) |
| `templateText` | `"Dear ${customer.name}"` | `completions` (names of the variables that are offered while typing, `["customer.name"]`), `placeholder`, `height` in pixels for several lines, then also `fullscreen`. Only for people who write templates, use `string` or `text` otherwise |
| `signature` | a PNG as data URL | `width`, `height`: size of the paper as CSS sizes, default `"480px"` and `"160px"`. It is never wider than the field |

```json
{
  "definition": { "type": "form", "fields": [
    { "type": "string", "name": "code", "label": "Voucher", "pattern": "[A-Z]{3}[0-9]{3}", "placeholder": "ABC123", "customValidity": "Three letters and three digits" },
    { "type": "text", "name": "message", "label": "Message", "maxlength": 500 },
    { "type": "email", "name": "email", "label": "Email" },
    { "type": "phone", "name": "phone", "label": "Phone", "autocomplete": "tel" },
    { "type": "url", "name": "website", "label": "Website", "placeholder": "https://" },
    { "type": "password", "name": "password", "label": "Password", "minlength": 8, "autocomplete": "new-password" },
    { "type": "search", "name": "query", "label": "Search" },
    { "type": "number", "name": "price", "label": "Price", "min": 0, "step": 0.01 },
    { "type": "range", "name": "volume", "label": "Volume", "min": 0, "max": 100, "step": 10 },
    { "type": "numberUnit", "name": "width", "label": "Width", "min": 0, "buttons": [{ "name": "px", "text": "px" }, { "name": "em", "text": "em" }] },
    { "type": "date", "name": "day", "label": "Day", "min": "2026-01-01" },
    { "type": "time", "name": "start", "label": "Start" },
    { "type": "datetime", "name": "appointment", "label": "Appointment" },
    { "type": "duration", "name": "length", "label": "Length" },
    { "type": "timer", "name": "work", "label": "Working time", "editable": true, "roundBy": 900, "round": "up" },
    { "type": "month", "name": "month", "label": "Month" },
    { "type": "week", "name": "week", "label": "Week" },
    { "type": "color", "name": "color", "label": "Color" },
    { "type": "icon", "name": "icon", "label": "Icon" },
    { "type": "upload", "name": "documents", "label": "Documents", "multiple": true, "maxFiles": 3, "maxSize": 5000000, "accept": [".pdf", "image/*"] },
    { "type": "imageUpload", "name": "logo", "label": "Logo", "maxSize": 1000000, "height": "120px", "fit": "contain" },
    { "type": "hidden", "name": "source", "default": "newsletter" },
    { "type": "sourceCode", "name": "script", "label": "Script", "mode": "json", "gutter": true, "height": 140 },
    { "type": "templateText", "name": "greeting", "label": "Greeting", "completions": ["customer.name", "customer.email"] },
    { "type": "signature", "name": "signature", "label": "Signature" }
  ] },
  "value": {
    "code": "ABC123", "message": "Hello\nworld", "email": "ada@example.com", "phone": "+49 30 1234", "website": "https://example.com",
    "password": "correct horse", "query": "tea", "price": 3.5, "volume": 40, "width": "12px", "day": "2026-12-24", "start": "18:30",
    "length": "01:30:00", "work": { "start": "2026-12-24T17:30:00.000Z", "duration": "00:45:00" },
    "appointment": "2026-12-24T18:30", "month": "2026-12", "week": "2026-W52", "color": "#d97706",
    "icon": { "name": "mail", "path": "M3 7a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-10M3 7l9 6l9 -6" },
    "documents": [{ "name": "a.txt", "type": "text/plain", "size": 2, "data": "data:text/plain;base64,aGk=" }],
    "logo": "data:image/gif;base64,R0lGODlhAQABAAAAACw=",
    "source": "newsletter", "script": "{}"
  }
}
```

## Reference: choices

| Type | Value | Own properties |
|------|-------|----------------|
| `checkbox` | `true` or `false` | `controlLabel`: the text next to the box. `label` is the heading above and can be left out |
| `switch` | `true` or `false` | `controlLabel` |
| `multipleChoice` | `"red"` | `options`, `layout` (`"vertical"` or `"horizontal"`), `other: true` adds a free text |
| `checkboxes` | `["red", "blue"]` | `options`, `layout`, `other`, `selectAll` (a checkbox for all options) |
| `select` | `"red"` | `options`, `searchThreshold` (search box if there are more options) |
| `list` | `"red"`, with `multiselect` `["red"]` | `options`, `multiselect`, `searchThreshold`, `max` (options shown at once), `selectAll` (with `multiselect`), `hideCheckmark`. Always open, takes more room than `select` |
| `tree` | `"id"` of the selected item | `items` (`[{ "id", "label", "icon", "children" }]`) or `source`, `preselect`, `height`. See "Trees" below |
| `picker` | `"id"`, with `multiselect` `["id"]` | `source` or `items`, `fields`, `layout`, `folders`, `actions`, `title`. See "Pickers" below |
| `combobox` | the value of an option, or the text entered by the user | `options`, `max` |
| `toggle` | the `name` of the pressed button | `buttons`: `[{ "name": "left", "text": "Left" }]`, optional `icon`, `tooltip`. No `options` |
| `scale` | `4` (a number) | `min` (default 1), `max` (default 5), `minLabel`, `maxLabel` |
| `grid` | `{ "mon": "am" }`, with `multiselect` `{ "mon": ["am"] }` | `rows` and `columns`: lists like `options`, `multiselect`. If it is `required`, every row has to be answered |
| `images` | `"cat"`, with `multiple` `["cat"]` | `images`: `[{ "value", "src", "label", "alt" }]`, `multiple`, `columnWidth`, `minColumns`, `maxColumns` |
| `locale` | `"en-us"` | No `options`: the languages are built in |
| `timezone` | `"Europe/Berlin"` | No `options` |
| `currency` | `"EUR"` | No `options` |

`layout` of `multipleChoice` and `checkboxes` is a word, not a layout object.

`select`, `list` and `combobox` can load their options from a server with `source`
instead of `options`, see "Options from a server" below.

Options of `select`, `list` and `combobox` can have a `group`. Neighbouring options
with the same group get a common heading: `{ "label": "Berlin", "value": "be", "group": "Germany" }`.

Options of `checkboxes` and `multipleChoice` can have a `description`, shown below the
label, and an `icon`, the name of a registered icon or the value of a field of the type `icon`.

```json
{
  "definition": { "type": "form", "fields": [
    { "type": "checkbox", "name": "terms", "controlLabel": "I accept the terms", "required": true },
    { "type": "switch", "name": "reminders", "label": "Reminders", "controlLabel": "Send me reminders" },
    { "type": "multipleChoice", "name": "size", "label": "Size", "layout": "horizontal", "options": [{ "label": "S", "value": "s" }, { "label": "M", "value": "m" }] },
    { "type": "multipleChoice", "name": "found", "label": "How did you find us?", "other": true, "options": [{ "label": "Search", "value": "search", "description": "Google, Bing and others" }, { "label": "Friends", "value": "friends" }] },
    { "type": "checkboxes", "name": "days", "label": "Days", "options": [{ "label": "Monday", "value": "mon" }, { "label": "Tuesday", "value": "tue" }] },
    { "type": "select", "name": "country", "label": "Country", "searchThreshold": 10, "options": [{ "label": "Germany", "value": "de" }, { "label": "France", "value": "fr" }] },
    { "type": "list", "name": "skills", "label": "Skills", "multiselect": true, "options": [{ "label": "Cooking", "value": "cooking" }, { "label": "Singing", "value": "singing" }] },
    { "type": "combobox", "name": "city", "label": "City", "options": [{ "label": "Berlin", "value": "berlin" }, { "label": "Paris", "value": "paris" }] },
    { "type": "toggle", "name": "align", "label": "Alignment", "buttons": [{ "name": "left", "text": "Left" }, { "name": "right", "text": "Right" }] },
    { "type": "images", "name": "pet", "label": "Pet", "images": [{ "value": "cat", "label": "Cat", "src": "data:image/gif;base64,R0lGODlhAQABAAAAACw=" }] },
    { "type": "scale", "name": "rating", "label": "How did you like it?", "minLabel": "Not at all", "maxLabel": "Very much" },
    { "type": "grid", "name": "shifts", "label": "Shifts", "rows": [{ "label": "Monday", "value": "mon" }, { "label": "Tuesday", "value": "tue" }], "columns": [{ "label": "Morning", "value": "am" }, { "label": "Evening", "value": "pm" }] },
    { "type": "locale", "name": "language", "label": "Language" },
    { "type": "timezone", "name": "timezone", "label": "Time zone" },
    { "type": "currency", "name": "currency", "label": "Currency" }
  ] },
  "value": { "terms": true, "reminders": false, "size": "m", "found": "A poster", "days": ["mon"], "country": "de", "skills": ["cooking"], "city": "Hamburg", "align": "left", "rating": 4, "shifts": { "mon": "am" }, "pet": "cat", "language": "en-us", "timezone": "Europe/Berlin", "currency": "EUR" }
}
```

### Options from a server

`source` is the name of a data source the application registers, `parameters` is
handed over to it:
`{ "type": "select", "name": "column", "label": "Column", "source": "columns", "parameters": { "sheet": "42" } }`.
With `options` as well, those come first, e.g. `{ "label": "None", "value": "none" }`.

```javascript
registerDataSource('columns', async ({ parameters, keys, search, cursor, signal }) => {
  const columns = await loadColumns(parameters.sheet, { signal })
  return { items: columns.map(({ id, name }) => ({ value: id, label: name })) }
})
```

A source with few options can always return all of them, like this one. A source
with many returns a part of them and a `cursor` or `more: true`. Then it is asked again
while the user scrolls, with `search` while the user types, and with `keys` for the
labels of stored values.

If `parameters` change, the options are loaded again and the value of a `select` or
`list` is removed. To depend on another field, change them in the `change` event:
`form.setField('1.parameters', { sheet })`. `form.findField('column').reload()` loads the
options again and keeps the value.

### Trees

`tree` shows nested items, of which one can be selected. `items` is the first
level. An item has `id`, `label` and optionally `icon`, `color` (of the icon), `badge`,
`children`, `open`, and `"selectable": false` if it only groups others.

With a `source` the children of items with `"hasChildren": true` are loaded when
they are opened. It works like the source of a `table` and gets the opened
item as `parent`. Without `items` it is asked for the first level as well, then
`parent` is undefined. `parameters`, `pageLength`, `height` and `emptyText` are the
same as for `table`. If only the first `children` of an item are given, `"more": true`
loads the others from the source. It gets their number as `start`, and the `cursor` of
the item.

The arrow keys select an item at once. With `"selectOnFocus": false` they only move the
focus until a click or Enter chooses an item, which also fires a click event with
`<name>.accept`. Use it for a tree in a popup and close the popup then.

With `"singleOpen": true` opening an item closes the others of the same level, e.g. for
categories of which the user needs only one at a time.

`itemActions` of an item are buttons at the end of its line. They fire a click event with
`<name>.<name of the button>`, `detail.value` is the item. With `"draggable": true` items
without children can be dragged out of the tree. It fires the event `drag`, and the
application decides what happens. Users also need a way without dragging, e.g. `accept`.

```json
{
  "definition": { "type": "form", "fields": [
    { "type": "tree", "name": "folder", "label": "Folder", "required": true, "items": [
      { "id": "f1", "label": "Documents", "open": true, "children": [{ "id": "f2", "label": "Invoices", "itemActions": [{ "type": "button", "name": "rename", "text": "Rename" }] }, { "id": "f3", "label": "Offers" }] },
      { "id": "f4", "label": "Pictures" }
    ] }
  ] },
  "value": { "folder": "f2" }
}
```

### Pickers

`picker` shows the name of what was picked. A click opens a dialog with the records
to pick another one. The value is the key of the record.

The records are described like those of a read-only `table`: `source` or `items`,
`parameters`, `key`, `fields`, `layout`, `search`, `group`, `pageLength`, `emptyText`
and `multiselect`, see "Tables". The first column has the name that is shown in the
form, and its `icon`.

| Property | Meaning |
|----------|---------|
| `folders` | A `tree` next to the records, with `items`, `source` and the other properties of a `tree`. The source of the records gets the selected folder as `parameters.folder` |
| `actions` | More buttons in the dialog, e.g. to create a record. With `"selection": true` they need a selected record |
| `title`, `placeholder` | Heading of the dialog, by default the label. Text as long as nothing was picked |
| `dialogLayout` | Arranges the fields `folder` and `records` in the dialog, see below |
| `width`, `height` | Width of the dialog, height of the records in it. `folders` can have a `height` of its own |

```json
{
  "definition": { "type": "form", "fields": [
    { "type": "picker", "name": "product", "label": "Product", "title": "Select a product", "required": true, "search": true,
      "fields": [{ "type": "label", "name": "name", "label": "Name" }, { "type": "currencyFormat", "name": "price", "label": "Price", "currency": "EUR" }],
      "items": [{ "id": "p1", "name": "Coffee", "price": 7.9 }, { "id": "p2", "name": "Tea", "price": 5.2 }] }
  ] },
  "value": { "product": "p1" }
}
```

By default the folders are to the left of the records with a divider the user can
drag, and above them if the dialog is narrow. `dialogLayout` replaces that with a
layout like that of a form, one for each size:

```javascript
dialogLayout: {
  xs: { formatter: 'columns', columns: [1], gaps: 'narrow', padding: 'wide' },
  m: { formatter: 'columns', columns: [1, 3], gaps: 'wide', padding: 'wide', resizable: true },
}
```

The form only stores the key. To show the name of a key that was stored before,
the source is asked with `keys` and returns these records:

```javascript
registerDataSource('files', async ({ keys, parameters, search, cursor, length, signal }) => {
  if (keys) return { items: await loadFiles(keys, { signal }) }
  return loadFolder(parameters.folder, { search, cursor, length, signal })
})
```

A button of `actions` fires a `click` event with `<name>.<name of the button>` and the
dialog stays open. `detail.value` is `{ folder, items }`. Afterwards the application
calls `reload()` or `pick(record)` of the field: `form.findField('file').pick(record)`.

## Reference: display

These show something and do not ask for anything. `label` and the `...Format`
types display the value stored under their `name`, or their `default`.

| Type | Shows | Own properties |
|------|-------|----------------|
| `title` | `label` as heading, `helpText` below it | |
| `markdown` | Formatted text from `default`. Scripts and styles are removed | |
| `label` | Text | `wrap`: `"wrap"` for long texts, `"lines"` also keeps their line breaks. `theme`: `"success"`, `"warning"` or `"danger"` for a colored box |
| `numberFormat` | A formatted number | `locale`, `style` (`"decimal"`, `"percent"`), `useGrouping`, `signDisplay` |
| `currencyFormat` | An amount | `currency` (`"EUR"`), `locale`, `currencyDisplay` |
| `dateFormat` | A date | `dateStyle`, `timeStyle` (`"short"`, `"medium"`, `"long"`, `"full"`), `locale` |
| `progress` | A bar, e.g. how many files have been copied. Without a value it shows that something is going on | `max`: value of a full bar, default `1`. `format`: text next to it, `"percent"` (default), `"count"` ("3 of 10") or `"none"`. `theme`: color of the bar, `"success"`, `"warning"` or `"danger"`. `locale` |
| `image` | A picture | `url`, `alt`, `width`, `height` (with both the picture fills this area), `align`. With a `name` the value of the form is the address, `url` is shown as long as there is none |
| `youtube` | A video | `url` (required), `width`, `align` |
| `iframe` | Another page, if that page allows it | `url` (required), `width`, `height` (default `"300px"`, `"auto"` for the height of the content, only for pages of the same server), `align` |
| `template` | `default`, which can be a Lit template | Only for definitions written in code, not for JSON |
| `button` | A button | see below |
| `link` | Text that can be clicked, for less important actions, e.g. "More settings" | those of a button, `align`: `"left"` (default), `"center"` or `"right"`. It fires a click event and has no address: links to other pages belong into a `markdown` |

Buttons: `text`, `buttonType` (`"submit"`, `"reset"`, or none), `theme: "primary"`
for the main action, `"warning"` or `"danger"` for one with consequences, `"success"` for one that shows that it has worked, `icon`, `iconPosition` (`"end"`: after the text), `tooltip`, `disabled`, `busy` (the action is still going on: it cannot be clicked but keeps the focus). `confirm` asks before the action:
`"click"` needs a second click on the button, which blinks in red, `true` asks in a
popup. `confirmationMessage` is the question. The application handles other
buttons with `form.addEventListener('click', e => e.detail.name)`, so they need a `name`.

With `"buttonType": "menu"` a button opens a menu with its `items`:
`{ "name", "text", "icon", "checked", "disabled", "shortcut", "tooltip", "group" }`.
Choosing one fires a click event with `<name of the button>.<name of the item>`,
`detail.value` is the item. `group` is the heading above neighbouring items, `shortcut` is only
shown. `{ "separator": true }` is a line. `checked` is not changed by Formsey. `confirm` does
not apply to menus. `rowActions` of a `table` and `itemActions` of a `tree` cannot have a menu.

A `link` can be a field, also in a `table`, the `trigger` of a `popupSection` or `dialogSection`, and one of the
`actions` of a `table`. `rowActions`, `itemActions` and the `actions` of a `dialogSection` or `picker` are always buttons.

```json
{
  "definition": { "type": "form", "fields": [
    { "type": "title", "label": "Your order", "helpText": "Check it before you send it" },
    { "type": "markdown", "default": "Delivery takes **3 days**. See the [terms](https://example.com/terms)." },
    { "type": "label", "name": "customer", "label": "Customer", "wrap": "wrap" },
    { "type": "numberFormat", "name": "discount", "label": "Discount", "style": "percent" },
    { "type": "currencyFormat", "name": "total", "label": "Total", "currency": "EUR" },
    { "type": "dateFormat", "name": "ordered", "label": "Ordered on", "dateStyle": "long" },
    { "type": "progress", "name": "packed", "label": "Packed", "max": 10, "format": "count" },
    { "type": "image", "url": "data:image/gif;base64,R0lGODlhAQABAAAAACw=", "alt": "Our shop", "width": "200px", "align": "center" },
    { "type": "button", "name": "delete", "text": "Delete", "confirm": true, "confirmationMessage": "Delete the order?" },
    { "type": "button", "name": "clear", "text": "Remove all", "confirm": "click" },
    { "type": "button", "name": "more", "text": "More", "buttonType": "menu", "items": [
      { "name": "print", "text": "Print", "shortcut": "Ctrl+P" },
      { "separator": true },
      { "name": "archive", "text": "Archive" }
    ] },
    { "type": "link", "name": "details", "text": "Show all items", "align": "right" },
    { "type": "button", "text": "Start over", "buttonType": "reset" },
    { "type": "button", "text": "Order", "buttonType": "submit", "theme": "primary" }
  ] },
  "value": { "customer": "Ada Lovelace", "discount": 0.1, "total": 99.5, "ordered": "2026-12-24", "packed": 3 }
}
```

The application moves a `progress` by setting the value of the form:
`form.value = { ...form.value, packed: 4 }`.

A video: `{ "type": "youtube", "label": "Introduction", "url": "https://www.youtube.com/watch?v=VIDEO_ID" }`.

Another page: `{ "type": "iframe", "label": "Map", "url": "https://example.com/map", "height": "400px" }`.

## Reference: containers

All containers can be nested in each other. `layout` is explained below.

| Type | Value | Own properties |
|------|-------|----------------|
| `form` | with a name `{ ... }` | `fields`, `layout`. Groups fields, `label` is the heading |
| `panel` | with a name `{ ... }` | `fields`, `layout`, `icon`. A group with a header |
| `optionalSection` | with a name `{ ... }`, or nothing while it is off. With `off` always `{ "on": true, ... }` | `control` (`"checkbox"` or `"switch"`), `controlLabel`, `fields`, `layout`, `off` (`{ "fields": [...], "layout": ... }` shown while it is off), `key` (of the state, default `"on"`) |
| `selectableSection` | `{ "<key>": "<selected value>", ... }` | `selections`, `key` (default `"selected"`), `control` (`"select"`, `"multipleChoice"` or `"list"`). The first selection is preselected unless `preselect` is `false`. `keepValues` keeps what was entered for the other selections |
| `repeatingSection` | `[{ ... }, { ... }]` | `fields`, `layout`, `min`, `max`. Needs a name. The user can change the order, unless `sortable` is `false`. `separator` is a text between the entries, e.g. `"or"`. `addText` one next to the plus that adds an entry. With a single field `plainValues: true` stores `["a", "b"]` instead of objects. `disabled` and `readonly` only lock the number and order of the entries |
| `tabs` | with a name `{ ... }` | `selections`, `location` (`"top"` or `"bottom"`), `expand` (tabs use the whole width) |
| `pages` | with a name `{ ... }` | `pages` (a form for each page), `progress` (`"dots"`, `"labels"` or `"none"`), `header: true` (a title bar with the `label` and `icon` of the current page), `height` (e.g. `"30em"`, the pages are scrolled and the buttons stay in place), `cancel` (`{}` adds a button, the application handles its `click` event), `cancelPosition` (`"end"`: the last button on the right instead of on the left, the dots are on the left), `back`, `next`, `done` (change the buttons, e.g. `{ "text": "Send", "buttonType": "submit" }`, `"done": false` hides the last one). The user can go on once the page is valid. Pages can have a rule in `visible` |
| `popupSection` | with a name `{ ... }` | `trigger` (a button), `fields`, `layout`, `width`, `maxHeight` (e.g. `"60vh"`, the popup is scrolled). With `"dropdown": true` the trigger looks like a `select`: as wide as the column, with an arrow |
| `dialogSection` | with a name `{ ... }` | `trigger`, `header`, `fields`, `layout`, `actions` (buttons), `width`, `height` |
| `table` | `{ "data": [{ ... }] }` | `fields`, `layout` with the columns, `addRows`, `min`, `max`, `search`, `rowActions`, `pageLength`, `selectable`, `key`. With a single field `plainValues: true` stores `{ "data": ["a", "b"] }`. Needs a name |
| `responsivePanel` | with a name `{ ... }` | `first`, `second`: two forms side by side, or as tabs if there is no room. Give both a `label` |
| `horizontalSplitPanel`, `verticalSplitPanel` | with a name `{ ... }` | `first`, `second`: two forms with a movable divider |

A **selection** is a form with `label` and `value`:
`{ "label": "By card", "value": "card", "fields": [...], "layout": {...} }`. If it has a
`name`, its fields are nested under that name; usually leave it out.

```json
{
  "definition": { "type": "form", "fields": [
    { "type": "form", "name": "company", "label": "Company", "fields": [{ "type": "string", "name": "title", "label": "Name of the company" }] },
    { "type": "form", "fields": [{ "type": "string", "name": "note", "label": "A group without a name" }] },
    { "type": "panel", "name": "contact", "label": "Contact", "fields": [{ "type": "email", "name": "email", "label": "Email" }] },
    { "type": "optionalSection", "name": "shipping", "control": "checkbox", "controlLabel": "Ship to a different address", "fields": [
      { "type": "string", "name": "street", "label": "Street", "required": true }
    ] },
    { "type": "selectableSection", "name": "payment", "label": "Payment", "key": "method", "control": "multipleChoice", "selections": [
      { "label": "Invoice", "value": "invoice", "fields": [{ "type": "string", "name": "vatId", "label": "VAT ID" }] },
      { "label": "Bank transfer", "value": "transfer", "fields": [{ "type": "string", "name": "iban", "label": "IBAN", "required": true }] }
    ] },
    { "type": "repeatingSection", "name": "guests", "label": "Guests", "min": 1, "max": 4, "fields": [
      { "type": "string", "name": "name", "label": "Name", "required": true }
    ] },
    { "type": "tabs", "selections": [
      { "label": "Food", "value": "food", "fields": [{ "type": "string", "name": "dish", "label": "Favourite dish" }] },
      { "label": "Drinks", "value": "drinks", "fields": [{ "type": "string", "name": "drink", "label": "Favourite drink" }] }
    ] },
    { "type": "pages", "name": "order", "done": { "text": "Order now" }, "pages": [
      { "label": "Size", "value": "size", "fields": [{ "type": "number", "name": "size", "label": "Size", "required": true }] },
      { "label": "Delivery", "value": "delivery", "fields": [{ "type": "date", "name": "day", "label": "Day" }] }
    ] },
    { "type": "popupSection", "name": "filter", "trigger": { "type": "button", "text": "Filter" }, "fields": [{ "type": "string", "name": "text", "label": "Contains" }] },
    { "type": "dialogSection", "name": "details", "header": "Details", "width": "24em", "trigger": { "type": "button", "text": "Edit details" },
      "actions": [{ "type": "button", "name": "ok", "text": "OK", "theme": "primary" }, { "type": "button", "name": "cancel", "text": "Cancel" }],
      "fields": [{ "type": "text", "name": "remark", "label": "Remark" }] },
    { "type": "responsivePanel", "name": "both", "first": { "label": "Left", "fields": [{ "type": "string", "name": "a", "label": "A" }] }, "second": { "label": "Right", "fields": [{ "type": "string", "name": "b", "label": "B" }] } },
    { "type": "horizontalSplitPanel", "name": "columns", "first": { "fields": [{ "type": "string", "name": "a", "label": "A" }] }, "second": { "fields": [{ "type": "string", "name": "b", "label": "B" }] } },
    { "type": "verticalSplitPanel", "name": "rows", "first": { "fields": [{ "type": "string", "name": "a", "label": "A" }] }, "second": { "fields": [{ "type": "string", "name": "b", "label": "B" }] } }
  ] },
  "value": {
    "company": { "title": "Engines Ltd" }, "note": "part of the enclosing form", "contact": { "email": "ada@example.com" },
    "shipping": { "street": "Main Street 1" }, "payment": { "method": "transfer", "iban": "DE00" },
    "guests": [{ "name": "Ada" }, { "name": "Charles" }], "dish": "Pasta", "drink": "Tea",
    "order": { "size": 42, "day": "2026-12-24" },
    "filter": { "text": "x" }, "details": { "remark": "y" }, "both": { "a": "1", "b": "2" }, "columns": { "a": "1", "b": "2" }, "rows": { "a": "1", "b": "2" }
  }
}
```

Dialogs: the action named `cancel` restores the previous answers. Every other
action validates the dialog, closes it and fires a `click` event. With `"closes": false`
it only fires the event. See "Waiting for the server" for actions that need time.

### Tables

A `table` shows records in rows and columns. `fields` describe the cells, the
columns are part of the layout. With `"mode": "edit"` (the default) the cells are
inputs. With `"mode": "readonly"` they are only displayed, for lists and for
picking records.

| Property | Meaning |
|----------|---------|
| `mode` | `"edit"` or `"readonly"` |
| `fields` | The cells. Use `label` or the `...Format` types for cells that are never edited |
| `layout` | The columns, see "Columns". Without it every field gets a column |
| `items` | Records that belong to the definition |
| `source`, `parameters` | Name of a data source and what is handed over to it, e.g. `{ "folder": "42" }`. The application registers the source, see below |
| `key` | Field with the unique key, by default `id` |
| `selectable` | Rows can be selected: several with `edit`, one with `readonly` |
| `search` | One search field for all columns, opened with the icon in front of the first name in the header. Not needed if columns are `searchable` |
| `query` | Searches for this text without a search field |
| `paging` | `"scroll"` loads more while scrolling, `"buttons"` shows one page at a time. By default `"scroll"` with a `source`, otherwise `"buttons"` if there is a `pageLength` |
| `pageLength` | Records per page |
| `height` | The rows scroll in a box of this height, e.g. `"300px"`. Without it the page scrolls |
| `followEnd` | `true` for logs and messages in a box with a `height`: it starts at the end, and the last row stays visible when rows are added, unless the user has scrolled up |
| `group` | Field with the heading. Records of a group have to follow each other |
| `rowActions` | Buttons in each row. A record changes them with `"rowActions": { "run": { "text": "Resume" }, "remove": false }` |
| `actions` | Buttons below the table |
| `emptyText` | Text without records |
| Only `edit`: `addRows`, `addText`, `min`, `max` | `"addRows": true` lets users add and remove rows. `addText` is a text next to the plus. New rows start with the defaults of the fields |
| Only `edit`: `sortable` | Users can move the rows in `data` by dragging. `false` switches it off |
| Only `readonly`: `multiselect`, `preselect` | Select several rows, select the first one at the beginning |
| Only `readonly`: `selectOnFocus` | `false`: the arrow keys only move the focus. A click, Enter or the space bar chooses a row and fires `<name>.accept` each time, also if it is selected already. For lists where choosing does something, e.g. shows the record. Not with `multiselect` |

`required` asks for at least one row with `edit` and for a selection with
`readonly`. The value is the same in both modes:

| Part of the value | Meaning |
|-------------------|---------|
| `data` | The rows of the user. With `items` or a `source` only those that were added |
| `changes` | Edited records of `items` or the `source`: `{ "<key>": { ... } }` |
| `removed` | Keys of removed records of `items` or the `source` |
| `selections` | Keys of the selected rows, always a list. Rows without a key have their position |

```json
{
  "definition": { "type": "form", "fields": [
    { "type": "table", "name": "invoice", "label": "Invoice", "pageLength": 10, "addRows": true, "required": true,
      "layout": { "xs": { "formatter": "table", "columns": [
        { "field": "item", "visible": true, "sortable": true, "searchable": true },
        { "field": "amount", "visible": true, "sortable": true, "horizontal": "right" }
      ] } },
      "fields": [
        { "type": "string", "name": "item", "label": "Item" },
        { "type": "number", "name": "amount", "label": "Amount", "min": 1, "default": 1 }
      ] },
    { "type": "table", "mode": "readonly", "name": "product", "label": "Product", "selectable": true, "required": true,
      "fields": [{ "type": "label", "name": "name", "label": "Name" }, { "type": "currencyFormat", "name": "price", "label": "Price", "currency": "EUR" }],
      "layout": { "xs": { "formatter": "table", "columns": [
        { "field": "name", "visible": true, "sortable": true, "description": "text" },
        { "field": "price", "visible": true, "sortable": true, "horizontal": "right" }
      ] } },
      "items": [{ "id": "p1", "name": "Coffee", "text": "250 g", "price": 7.9 }, { "id": "p2", "name": "Tea", "text": "100 g", "price": 5.2 }] }
  ] },
  "value": { "invoice": { "data": [{ "item": "Coffee", "amount": 2 }, { "item": "Tea", "amount": 1 }] }, "product": { "selections": ["p1"] } }
}
```

Records from a server:

```javascript
import { registerDataSource } from '@formsey/core'

registerDataSource('files', async ({ search, filters, parameters, sortedBy, sortDirection, cursor, start, length, signal }) => {
  const response = await fetch('/files?' + new URLSearchParams({ search: search ?? '', sort: sortedBy ?? '', cursor: cursor ?? '', length }), { signal })
  if (!response.ok) throw new Error(response.statusText)
  return response.json() // { items: [{ id, name }], cursor: 'next page, or nothing at the end' }
})
```

`search` is the text for all columns, `filters` the texts for single ones:
`{ "name": "coffee" }`. Columns that are `sortable` ask the source again:
`sortedBy` is the field, `sortDirection` is `"ascending"` or `"descending"`.
Without a source the table searches and sorts itself.

A button of a row fires a `click` event with `<name>.<name of the button>`, with
`readonly` a double click or Enter one with `<name>.accept`. `detail.value` is the
record. Use a `repeatingSection` if an entry does not fit into one line.

### Columns

This is the layout of a `table`. With other sizes than `xs` there can be fewer
columns on a phone.

| Property of a column | Meaning |
|----------------------|---------|
| `field`, `visible` | Name of the field. The column is only shown with `"visible": true` |
| `sortable` | A click on the header sorts |
| `searchable` | The column has its own search field: the icon in front of its name opens it on top of the name. Several columns can be searched at the same time |
| `horizontal` | `"left"`, `"center"` or `"right"` |
| `width` | `{ "selection": "minmax", "value": { "minWidth": 5, "minWidthUnit": "em", "maxWidth": 10, "maxWidthUnit": "em" } }` |
| `icon`, `badge`, `description` | Names of fields of the record that are shown in front of, next to and below the text. An icon is the name of a registered one or the URL of a picture |
| `badgePosition` | `"description"`: the badge is below the text, in front of the description |
| `color` | Name of a field of the record with a CSS color, e.g. `"#16a34a"`: the icon has this color, a picture is round and has a ring in it |

The layout itself has `rowHeight` (`"s"` to `"xl"`), `vertical` (`"top"`,
`"middle"`, `"bottom"`), `fill` (`"shrink"` makes the table as narrow as possible)
and `fixedColumns`, the number of columns that stay visible while scrolling. `rowTheme` is
the name of a field of the record, which contains the color of the row: `"muted"`,
`"success"`, `"warning"`, `"danger"` or `"default"`. Add an icon or a text that says the
same, because not everybody sees the color.

A log that shows the latest entries. A click or Enter chooses one of them:

```json
{
  "definition": { "type": "form", "fields": [
    { "type": "progress", "name": "storage", "label": "Storage", "max": 100, "theme": "warning" },
    { "type": "table", "mode": "readonly", "name": "log", "label": "Log", "height": "160px", "followEnd": true, "selectable": true, "selectOnFocus": false,
      "fields": [{ "type": "label", "name": "text", "wrap": "lines" }],
      "layout": { "xs": { "formatter": "table", "rowTheme": "level", "columns": [
        { "field": "text", "visible": true, "icon": "icon", "color": "color", "description": "time" }
      ] } },
      "items": [
        { "id": "1", "text": "Backup started", "time": "8:00", "icon": "Play", "color": "#16a34a", "level": "muted" },
        { "id": "2", "text": "2 files could not be read:\nreport.pdf\nnotes.txt", "time": "8:02", "icon": "Cancel", "level": "danger" }
      ] }
  ] },
  "value": { "storage": 80, "log": { "selections": ["2"] } }
}
```

## Reference: compound fields

| Type | Value | Own properties |
|------|-------|----------------|
| `name` | `{ "givenName", "familyName" }`, plus `prefix`, `additionalName`, `suffix` | `includePrefix`, `includeAdditionalName`, `includeSuffix` |
| `address` | `{ "addressLine1", "addressLine2", "city", "postalCode", "state", "country" }` | `includeAddressLine1`, `includeAddressLine2`, `includeCity`, `includePostalCode`, `includeState`, `includeCountry`, and a label for each: `labelCity`, ... |

An `address` **shows nothing without `include...`**. The parts cannot be marked as
required: use single fields if they have to be.

```json
{
  "definition": { "type": "form", "fields": [
    { "type": "name", "name": "person", "label": "Name" },
    { "type": "address", "name": "address", "label": "Address", "includeAddressLine1": true, "includePostalCode": true, "includeCity": true, "labelCity": "Town" }
  ] },
  "value": { "person": { "givenName": "Ada", "familyName": "Lovelace" }, "address": { "addressLine1": "Main Street 1", "postalCode": "12345", "city": "London" } }
}
```

## Layouts

`layout` belongs to `form` and the other containers with `fields`. It maps sizes
to layouts. A size without a layout uses the next smaller one, so **always define
`xs`** and add `m` or `l` for wider forms. The size depends on the width of the
form, not of the window: `xs` below 320 pixels, `s` below 568, `m` below 768, `l`
below 1024, `xl` above.

| `formatter` | Properties |
|-------------|------------|
| `columns` | `columns`: relative widths, `[1]`, `[1, 1]`, `[2, 1]`. The fields fill the columns row by row |
| `areas` | `columns` as above and `areas`: one string per row with the names of the fields, the same name again to span columns, `.` for an empty cell. Every field has to appear |
| `flex` | `direction` (`"horizontal"`, `"vertical"`), `horizontal` (`"left"`, `"center"`, `"right"`, `"expand"`), `vertical`, `wrap` (`"wrap"`), `grow`: `{ "<name>": 1 }` |
| `table` | Only for `table`, see "Columns" |

`columns` and `areas` with `"resizable": true` have dividers between the columns that
the user can drag to change their width.

All: `gaps`, `padding` and `margin` with `"none"`, `"narrow"` or `"wide"`;
`border` (`"sharp"`, `"soft"`), `elevation` (0 to 3). Use `padding` on the outermost
form only.

In `areas` a field without a name is addressed by its type and a counter:
`button0` is the first button without a name, `title0` the first title.

```json
{
  "definition": {
    "type": "form",
    "layout": {
      "xs": { "formatter": "columns", "columns": [1], "gaps": "narrow", "padding": "wide" },
      "m": { "formatter": "areas", "columns": [1, 1, 1], "gaps": "wide", "padding": "wide", "areas": [
        "title0 title0 title0",
        "firstName lastName lastName",
        "message message message",
        ". . button0"
      ] }
    },
    "fields": [
      { "type": "title", "label": "Contact" },
      { "type": "string", "name": "firstName", "label": "First name" },
      { "type": "string", "name": "lastName", "label": "Last name" },
      { "type": "text", "name": "message", "label": "Message" },
      { "type": "button", "text": "Send", "buttonType": "submit", "theme": "primary" }
    ]
  },
  "value": { "firstName": "Ada" }
}
```

## Working with a form in code

Paths address nested answers: `address.city`, `guests[0].name`.

| Call or event | Purpose |
|---------------|---------|
| `form.value` | The current answers |
| `form.getValue(path)`, `form.setValue(path, value)` | Read or change one answer |
| `form.reportValidity()` | Shows all errors, returns `true` if the form is valid |
| `form.setCustomValidity(new InvalidErrors([[path, new InvalidError("text", true)]]))` | Shows errors found by the server |
| `form.reset()` | Restores the initial answers |
| `submit` event | `detail.value`. Only for valid forms |
| `change` event | `detail.name` is the path of the changed field, `detail.value` the value of the form |
| `click` event | `detail.name` is the path of the button |
| `drag` event | An item is dragged out of a `tree`: `detail.value` is the item, `detail.phase` is `start`, `move`, `drop` or `cancel`, `detail.x` and `detail.y` the position in the window |

### Waiting for the server

A listener of `click` that needs time hands over its promise. Until then the button is
busy, a dialog stays open and `pages` stay on their page:

```javascript
form.addEventListener('click', e => {
  if (e.detail.name == 'account.save') e.waitUntil(save(e.detail.value, e.signal))
})

async function save(account, signal) {
  const response = await fetch('/accounts', { method: 'POST', body: JSON.stringify(account), signal })
  if (response.status == 409) throw new InvalidErrors([['account.address', new InvalidError('Already used')]])
  if (!response.ok) throw new InvalidError('The account could not be saved')
}
```

`InvalidErrors` are shown at the fields, the text of an `InvalidError` in the dialog or
below the button. Other errors are logged, the user sees a general message. `waitUntil`
has to be called by the listener itself, not after an `await`. If the user cancels, `signal`
is aborted.

The message of a field is a pill below the control. It takes no room and may lie on top of
what is below. A long one has several lines, so keep messages short. In a `table` a cell
with an error has a red frame, and its message is visible while the mouse is over the cell
or the user is in it. With the CSS variable `--formsey-error-layout: line` it is a text in
a line of its own.

Set `form.definition` and `form.value` to new objects to change them. Formsey does
not notice changes inside of an object that is already set.

## Common mistakes

| Wrong | Right |
|-------|-------|
| `"type": "textarea"`, `"dropdown"`, `"radio"`, `"boolean"`, `"file"`, `"tel"`, `"integer"` | `text`, `select`, `multipleChoice`, `checkbox`, `upload`, `phone`, `number` |
| `"options": ["Red", "Green"]` | `[{ "label": "Red", "value": "red" }, ...]` |
| `toggle` with `options` | `buttons` with `name` and `text` |
| `image` with `src` | `url`. Only the entries of `images` have `src` |
| `"accept": ".pdf"` | `[".pdf"]` |
| `"minLength"`, `"maxLength"` | `minlength`, `maxlength` |
| `label` for the text next to a checkbox | `controlLabel` |
| Prices with `number` but without `step` | `"step": 0.01` |
| `tabs` with `fields` | `selections`, each with its own `fields` |
| `pages` with `fields` or `selections` | `pages`, each with its own `fields` |
| A button without `buttonType` to send the form | `"buttonType": "submit"` |
| A layout with `m` but without `xs` | Define `xs` as well |
| `"visible": "method == 'POST'"`, `"if"`, `"showIf"` | `"visible": { "field": "method", "is": "POST" }` |

## Check before you finish

- Every `type` appears in this file, every answer has a unique `name` and a `label`.
- Choices have `options` with `label` and `value`, `toggle` and `numberUnit` have `buttons`.
- Only answers that are really needed are `required`.
- `areas` contain every field, and there is a layout for `xs`.
- There is exactly one primary submit button.
