import { customField, getLibrary } from '@formsey/core';
import { StringField } from './StringField';

/** `<formsey-password>`, field type `password`: Text field with hidden input. */
@customField("formsey-password")
export class PasswordField extends StringField {
  protected get type(): "password" {
    return "password"
  }
}

getLibrary("native").registerField("password", "formsey-password", "@formsey/fields-native/PasswordField")
