import { customField, getLibrary } from '@formsey/core';
import { StringField } from './StringField';

/**
 * `<formsey-week-material>`, field type `week`: A week field
 * rendered with Material Web components.
 */
@customField("formsey-week-material")
export class WeekField extends StringField {
  protected get type(): "week" {
    return "week"
  }
}

getLibrary("material").registerField("week", "formsey-week-material", "@formsey/fields-material/WeekField")
