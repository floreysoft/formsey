import { customField, getLibrary, StringFieldDefinition } from '@formsey/core';
import '@vaadin/email-field';
import { InputField } from './InputField';

/**
 * `<formsey-email-vaadin>`, field type `email`: A field for email addresses
 * rendered with Vaadin web components.
 */
@customField("formsey-email-vaadin")
export class EmailField extends InputField<StringFieldDefinition, string> {
  protected get tag() {
    return "vaadin-email-field"
  }
}

getLibrary("vaadin").registerField("email", "formsey-email-vaadin", "@formsey/fields-vaadin/EmailField")
