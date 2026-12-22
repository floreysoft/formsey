import { customField, getLibrary } from '@formsey/core';
import { DateField } from './DateField';

/** `<formsey-week>`, field type `week`: Native week input. */
@customField("formsey-week")
export class WeekField extends DateField {
  protected get type(): "week" {
    return "week"
  }
}

getLibrary("native").registerField("week", "formsey-week", "@formsey/fields-native/WeekField")
