import { customField, getLibrary } from '@formsey/core';
import { StringField } from './StringField';

/**
 * `<formsey-week-vaadin>`, field type `week`: A week field rendered with
 * Vaadin web components.
 */
@customField("formsey-week-vaadin")
export class WeekField extends StringField {
  protected get type(): "week" {
    return "week"
  }
}

getLibrary("vaadin").registerField("week", "formsey-week-vaadin", "@formsey/fields-vaadin/WeekField")
