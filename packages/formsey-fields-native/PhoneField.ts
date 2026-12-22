import { customField, getLibrary } from '@formsey/core';
import { StringField } from './StringField';

/** `<formsey-phone>`, field type `phone`: Text field for a phone number (`type="tel"`). */
@customField("formsey-phone")
export class PhoneField extends StringField {
  protected get type(): "tel" {
    return "tel"
  }
}

getLibrary("native").registerField("phone", "formsey-phone", "@formsey/fields-native/PhoneField")
