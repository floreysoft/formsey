# @formsey/fields-native

The complete field library of [Formsey](https://github.com/floreysoft/formsey), responsive forms from JSON
definitions. All fields are built on plain HTML controls.

```
npm install @formsey/fields-native
```

```js
import '@formsey/fields-native'

const form = document.createElement('formsey-form')
form.definition = {
  type: "form",
  fields: [
    { type: "string", name: "name", label: "Name", required: true },
    { type: "button", buttonType: "submit", text: "Send", theme: "primary" }
  ]
}
form.addEventListener('submit', e => console.log(e.detail.value))
document.body.append(form)
```

The look is controlled by CSS custom properties, e.g.
`--formsey-accent-color`, set on the page or with `form.settings`.

## More

Definitions, layouts, events and validation are described in the
[documentation of Formsey](https://github.com/floreysoft/formsey#readme).

## License

MIT
