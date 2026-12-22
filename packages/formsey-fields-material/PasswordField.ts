import { customField, getLibrary } from '@formsey/core';
import { StringField } from './StringField';

/**
 * `<formsey-password-material>`, field type `password`: A password field
 * rendered with Material Web components.
 */
@customField("formsey-password-material")
export class PasswordField extends StringField {
  protected get type(): "password" {
    return "password"
  }
}

getLibrary("material").registerField("password", "formsey-password-material", "@formsey/fields-material/PasswordField")
