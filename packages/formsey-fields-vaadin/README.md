# @formsey/fields-vaadin

Fields for [Formsey](https://github.com/floreysoft/formsey) rendered with Vaadin web components. Everything
without a Vaadin counterpart, such as sections, tabs and tables, comes from
`@formsey/fields-native` in matching colors.

```
npm install @formsey/fields-vaadin @vaadin/vaadin-lumo-styles
```

```js
import '@vaadin/vaadin-lumo-styles/lumo.css'
import '@formsey/fields-vaadin'
import { getLibrary } from '@formsey/core'

form.library = getLibrary("vaadin")
form.settings = { theme: "auto" }
```

`theme` is `light`, `dark` or `auto`. The dark mode relies on the CSS function
`light-dark()`, which build tools may replace for old browsers. With Vite set
`build.cssTarget` to `['chrome123', 'firefox120', 'safari17.5']`.

## More

Definitions, layouts, events and validation are described in the
[documentation of Formsey](https://github.com/floreysoft/formsey#readme).

## License

MIT
