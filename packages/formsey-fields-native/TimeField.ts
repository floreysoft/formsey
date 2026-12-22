import { customField, getLibrary } from '@formsey/core';
import { DateField } from './DateField';

/** `<formsey-time>`, field type `time`: Native time input. */
@customField("formsey-time")
export class TimeField extends DateField {
  protected get type(): "time" {
    return "time"
  }
}

getLibrary("native").registerField("time", "formsey-time", "@formsey/fields-native/TimeField")
