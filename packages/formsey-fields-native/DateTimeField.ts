import { customField, getLibrary } from '@formsey/core';
import { DateField } from './DateField';

/** `<formsey-datetime>`, field type `datetime`: Native input for date and time (`datetime-local`). */
@customField("formsey-datetime")
export class DateTimeField extends DateField {
  protected get type(): "datetime-local" {
    return "datetime-local"
  }
}

getLibrary("native").registerField("datetime", "formsey-datetime", "@formsey/fields-native/DateTimeField")
