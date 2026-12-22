# @formsey/core

The core of [Formsey](https://github.com/floreysoft/formsey), responsive forms from JSON definitions:
`<formsey-form>`, the base classes for fields, the registry, layouts, events
and validation. It contains no visible fields. Install a field library, which
brings the core with it:

```
npm install @formsey/fields-native
```

Install this package directly to write your own fields:

```ts
import { customField, getLibrary, LabeledField, type InputFieldDefinition } from '@formsey/core'
import { html } from 'lit'

@customField("my-rating")
export class RatingField extends LabeledField<InputFieldDefinition, string> {
  protected renderField() {
    return html`<input type="range" min="1" max="5" id=${this.controlId} .value=${this.value ?? "3"}
      @input=${this.inputted} @change=${this.changed}>`
  }
}

getLibrary("native").registerField("rating", "my-rating", "my-package/RatingField")
```

## More

Definitions, layouts, events and validation are described in the
[documentation of Formsey](https://github.com/floreysoft/formsey#readme).

All field types with their properties and values are listed in
[AI-GUIDE.md](AI-GUIDE.md), a guide for AI agents that create forms.

## License

MIT
