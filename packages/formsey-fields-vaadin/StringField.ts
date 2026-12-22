import { customField, getLibrary, StringFieldDefinition } from '@formsey/core';
import '@vaadin/text-field';
import { InputField } from './InputField';

/**
 * `<formsey-string-vaadin>`, field type `string`: A single line text field
 * rendered with Vaadin web components.
 */
@customField("formsey-string-vaadin")
export class StringField<T extends StringFieldDefinition = StringFieldDefinition> extends InputField<T, string> {
  protected get tag() {
    return "vaadin-text-field"
  }
}

getLibrary("vaadin").registerField("string", "formsey-string-vaadin", "@formsey/fields-vaadin/StringField")
