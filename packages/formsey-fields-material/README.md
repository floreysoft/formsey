# @formsey/fields-material

Fields for [Formsey](https://github.com/floreysoft/formsey) rendered with the Material Design components of
`@material/web`. Everything without a Material counterpart, such as sections,
tabs and tables, comes from `@formsey/fields-native` in matching colors.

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
With `none` the tokens of the page apply.

## More

Definitions, layouts, events and validation are described in the
[documentation of Formsey](https://github.com/floreysoft/formsey#readme).

## License

MIT
