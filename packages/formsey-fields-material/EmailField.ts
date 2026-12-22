import { customField, getLibrary } from '@formsey/core';
import { StringField } from './StringField';

/**
 * `<formsey-email-material>`, field type `email`: A field for email addresses
 * rendered with Material Web components.
 */
@customField("formsey-email-material")
export class EmailField extends StringField {
  protected get type(): "email" {
    return "email"
  }
}

getLibrary("material").registerField("email", "formsey-email-material", "@formsey/fields-material/EmailField")
