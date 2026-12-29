import { customField, getLibrary } from '@formsey/core';
import '@vaadin/time-picker';
import { DateField } from './DateField';

/**
 * `<formsey-time-vaadin>`, field type `time`: A time field rendered with
 * Vaadin web components. The value is a text like `18:00`.
 */
@customField("formsey-time-vaadin")
export class TimeField extends DateField {
  protected get tag() {
    return "vaadin-time-picker"
  }

  protected get limits(): { [key: string]: any } {
    const { min, max, step } = (this.definition || {}) as any
    return { min: min ?? "", max: max ?? "", step }
  }
}

getLibrary("vaadin").registerField("time", "formsey-time-vaadin", "@formsey/fields-vaadin/TimeField")
