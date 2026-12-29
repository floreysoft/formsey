# @formsey/fields-native-extended

Heavier fields for [Formsey](https://github.com/floreysoft/formsey), an addition to `@formsey/fields-native`:

| Type | Shows |
|------|-------|
| `markdown` | Markdown with highlighted code blocks. The HTML is sanitized. |
| `sourceCode` | The code editor Ace |
| `templateText` | A text input or text area that offers variables while typing, `completions` contains their names |
| `signature` | A sheet of paper to sign on, the value is an image as data URL |

```
npm install @formsey/fields-native-extended
```

```js
import '@formsey/fields-native'
import '@formsey/fields-native-extended'
```

A variable is inserted as `${customer.name}`. To insert something else, listen to
`insertVariable`, prevent it and call `event.detail.insert(text)`.

With `fullscreen` a button enlarges `sourceCode`, and `templateText` with a
`height`, to the whole window.

Ace loads modes, themes and workers at runtime from `/ace`: serve
`node_modules/ace-builds/src-min-noconflict` under that path.

## More

Definitions, layouts, events and validation are described in the
[documentation of Formsey](https://github.com/floreysoft/formsey#readme).

## License

MIT
