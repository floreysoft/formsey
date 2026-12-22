import { customField, getLibrary } from '@formsey/core';
import { StringField } from './StringField';

/**
 * `<formsey-time-vaadin>`, field type `time`: A time field rendered with
 * Vaadin web components.
 */
@customField("formsey-time-vaadin")
export class TimeField extends StringField {
  protected get type(): "time" {
    return "time"
  }
}

getLibrary("vaadin").registerField("time", "formsey-time-vaadin", "@formsey/fields-vaadin/TimeField")
