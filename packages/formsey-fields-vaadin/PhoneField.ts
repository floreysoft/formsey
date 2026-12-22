import { customField, getLibrary } from '@formsey/core';
import { StringField } from './StringField';

/**
 * `<formsey-phone-vaadin>`, field type `phone`: A field for phone numbers
 * rendered with Vaadin web components.
 */
@customField("formsey-phone-vaadin")
export class PhoneField extends StringField {
  protected get type(): "tel" {
    return "tel"
  }
}

getLibrary("vaadin").registerField("phone", "formsey-phone-vaadin", "@formsey/fields-vaadin/PhoneField")
