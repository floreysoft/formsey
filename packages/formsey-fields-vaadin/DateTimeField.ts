import { customField, getLibrary } from '@formsey/core';
import { StringField } from './StringField';

/**
 * `<formsey-datetime-vaadin>`, field type `datetime`: A field for date and
 * time rendered with Vaadin web components.
 */
@customField("formsey-datetime-vaadin")
export class DateTimeField extends StringField {
  protected get type(): "datetime-local" {
    return "datetime-local"
  }
}

getLibrary("vaadin").registerField("datetime", "formsey-datetime-vaadin", "@formsey/fields-vaadin/DateTimeField")
