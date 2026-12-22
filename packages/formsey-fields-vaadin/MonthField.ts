import { customField, getLibrary } from '@formsey/core';
import { StringField } from './StringField';

/**
 * `<formsey-month-vaadin>`, field type `month`: A month field rendered with
 * Vaadin web components.
 */
@customField("formsey-month-vaadin")
export class MonthField extends StringField {
  protected get type(): "month" {
    return "month"
  }
}

getLibrary("vaadin").registerField("month", "formsey-month-vaadin", "@formsey/fields-vaadin/MonthField")
