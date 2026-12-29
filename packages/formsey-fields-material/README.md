# @formsey/fields-material

Fields for [Formsey](https://github.com/floreysoft/formsey) rendered with the Material Design components of
`@material/web`. Everything else, such as buttons, sections, tabs, tables and
dialogs, comes from `@formsey/fields-native` in the look of Material 3.

```
npm install @formsey/fields-material
```

```js
import '@formsey/fields-material'
import { getLibrary } from '@formsey/core'

form.library = getLibrary("material")
form.settings = { theme: { selected: "dark" } }
```

`selected` is `light`, `dark`, `custom` or `none`. A custom theme sets the
design tokens of Material:
`{ selected: "custom", custom: { "--md-sys-color-primary": "#00639b" } }`.
With `none` the tokens of the page apply. Without a `theme` the setting `mode` of
the native library decides: `light`, `dark` or `auto`.

## More

Definitions, layouts, events and validation are described in the
[documentation of Formsey](https://github.com/floreysoft/formsey#readme).

## License

MIT
