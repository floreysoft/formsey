import { customField, getLibrary } from '@formsey/core';
import { DateField } from './DateField';

/** `<formsey-month>`, field type `month`: Native month input. */
@customField("formsey-month")
export class MonthField extends DateField {
  protected get type(): "month" {
    return "month"
  }
}

getLibrary("native").registerField("month", "formsey-month", "@formsey/fields-native/MonthField")
