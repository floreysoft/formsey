# @formsey/fields-compound

Fields for [Formsey](https://github.com/floreysoft/formsey) that are composed of other fields: `name` and
`address`. They work with every field library.

```
npm install @formsey/fields-native @formsey/fields-compound
```

```js
import '@formsey/fields-native'
import '@formsey/fields-compound'

const definition = {
  type: "address", name: "address", label: "Address",
  includeAddressLine1: true, includePostalCode: true, includeCity: true, labelCity: "Town"
}
```

Every part has a flag to include it and an optional label.

## More

Definitions, layouts, events and validation are described in the
[documentation of Formsey](https://github.com/floreysoft/formsey#readme).

## License

MIT
