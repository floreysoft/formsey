import { customField, getLibrary } from '@formsey/core';
import { StringField } from './StringField';

/**
 * `<formsey-time-material>`, field type `time`: A time field
 * rendered with Material Web components.
 */
@customField("formsey-time-material")
export class TimeField extends StringField {
  protected get type(): "time" {
    return "time"
  }
}

getLibrary("material").registerField("time", "formsey-time-material", "@formsey/fields-material/TimeField")
