import { customField, getLibrary, TextFieldDefinition } from '@formsey/core';
import { InputField } from './InputField';

/**
 * `<formsey-text-material>`, field type `text`: A multi line text field
 * rendered with Material Web components.
 */
@customField("formsey-text-material")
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

  protected get type(): any {
    return "textarea"
  }
}

getLibrary("material").registerField("text", "formsey-text-material", "@formsey/fields-material/TextField")
