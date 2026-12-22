import { customField, getLibrary } from '@formsey/core';
import { StringField } from './StringField';

/**
 * `<formsey-month-material>`, field type `month`: A month field
 * rendered with Material Web components.
 */
@customField("formsey-month-material")
export class MonthField extends StringField {
  protected get type(): "month" {
    return "month"
  }
}

getLibrary("material").registerField("month", "formsey-month-material", "@formsey/fields-material/MonthField")
