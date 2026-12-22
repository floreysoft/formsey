import { customField, getLibrary } from '@formsey/core';
import { StringField } from './StringField';

/**
 * `<formsey-datetime-material>`, field type `datetime`: A field for date and time
 * rendered with Material Web components.
 */
@customField("formsey-datetime-material")
export class DateTimeField extends StringField {
  protected get type(): "datetime-local" {
    return "datetime-local"
  }
}

getLibrary("material").registerField("datetime", "formsey-datetime-material", "@formsey/fields-material/DateTimeField")
