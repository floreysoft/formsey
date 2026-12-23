# @formsey/fields-icon

A field for [Formsey](https://github.com/floreysoft/formsey) to pick an icon, an addition to `@formsey/fields-native`:

| Type | Shows |
|------|-------|
| `icon` | A button with the picked icon that opens a popup with more than 5,000 icons, a search, groups and the icons used recently |

```
npm install @formsey/fields-icon
```

```js
import '@formsey/fields-native'
import '@formsey/fields-icon'
```

The value contains the name and the drawing, the outline of an SVG path:

```json
{ "name": "mail", "path": "M3 7a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v10..." }
```

Definitions accept it wherever they accept the name of an icon, for example as
`icon` of a `button`. Forms that only show icons do not need this package. The
icons (about 330 KB compressed) are loaded when the popup is opened for the first
time. The names of the icons and most of the words found by the search are English.

## More

Definitions, layouts, events and validation are described in the
[documentation of Formsey](https://github.com/floreysoft/formsey#readme).

## License

MIT. The icons are outline icons of [Tabler](https://tabler.io/icons), MIT License,
Copyright (c) 2020-2026 Paweł Kuna. The full text is part of `tabler.js`. Logos in the group
"Brands" are trademarks of their owners.
