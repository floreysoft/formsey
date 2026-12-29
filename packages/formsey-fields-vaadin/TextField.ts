import { customField, getLibrary, TextFieldDefinition } from '@formsey/core';
import '@vaadin/text-area';
import { InputField } from './InputField';

/**
 * `<formsey-text-vaadin>`, field type `text`: A multi line text field rendered
 * with Vaadin web components.
 */
@customField("formsey-text-vaadin")
export class TextField extends InputField<TextFieldDefinition, string> {
  static multiline = true

  constructor() {
    super()
    // Keys that edit the text must not trigger actions of an enclosing dialog or toolbar
    this.addEventListener("keydown", e => {
      if (["Enter", "ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.stopPropagation()
      }
    })
  }

  protected get tag() {
    return "vaadin-text-area"
  }
}

getLibrary("vaadin").registerField("text", "formsey-text-vaadin", "@formsey/fields-vaadin/TextField")
