import { customField, getLibrary } from '@formsey/core';
import { StringField } from './StringField';

/** `<formsey-email>`, field type `email`: Text field that validates an email address. */
@customField("formsey-email")
export class EmailField extends StringField {
  protected get type(): "email" {
    return "email"
  }
}

getLibrary("native").registerField("email", "formsey-email", "@formsey/fields-native/EmailField")
