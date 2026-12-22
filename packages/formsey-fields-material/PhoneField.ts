import { customField, getLibrary } from '@formsey/core';
import { StringField } from './StringField';

/**
 * `<formsey-phone-material>`, field type `phone`: A field for phone numbers
 * rendered with Material Web components.
 */
@customField("formsey-phone-material")
export class PhoneField extends StringField {
  protected get type(): "tel" {
    return "tel"
  }
}

getLibrary("material").registerField("phone", "formsey-phone-material", "@formsey/fields-material/PhoneField")
