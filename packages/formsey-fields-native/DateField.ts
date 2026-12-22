import { customField, DateFieldDefinition, getLibrary } from '@formsey/core';
import { InputField } from './InputField';

/**
 * `<formsey-date>`, field type `date`: Native date input. The value is an ISO
 * date string.
 */
@customField("formsey-date")
export class DateField extends InputField<DateFieldDefinition, string> {
  protected get type(): "date" | "month" | "week" | "time" | "datetime-local" {
    return "date"
  }
}

getLibrary("native").registerField("date", "formsey-date", "@formsey/fields-native/DateField")
