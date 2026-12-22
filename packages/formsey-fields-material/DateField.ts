import { customField, getLibrary } from '@formsey/core';
import { StringField } from './StringField';

/**
 * `<formsey-date-material>`, field type `date`: A date field
 * rendered with Material Web components.
 */
@customField("formsey-date-material")
export class DateField extends StringField {
  protected get type(): "date" {
    return "date"
  }
}

getLibrary("material").registerField("date", "formsey-date-material", "@formsey/fields-material/DateField")
