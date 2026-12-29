import { customField, getLibrary } from '@formsey/core';
import '@vaadin/date-time-picker';
import { DateField } from './DateField';
import { inputBox } from './InputField';

/**
 * `<formsey-datetime-vaadin>`, field type `datetime`: Two fields for the date
 * and the time rendered with Vaadin web components. The value is a text like
 * `2026-12-24T18:00`.
 */
@customField("formsey-datetime-vaadin")
export class DateTimeField extends DateField {
  protected get tag() {
    return "vaadin-date-time-picker"
  }

  public get alignmentElement(): Element | undefined {
    return inputBox(this.component?.querySelector("[slot=date-picker]") || undefined)
  }

  /** The two inputs tell that they are required. A group must not have the attribute. */
  protected updateInput() {
    super.updateInput()
    this.component?.removeAttribute("aria-required")
  }

  protected get limits(): { [key: string]: any } {
    const { min, max, step } = (this.definition || {}) as any
    return { min, max, step }
  }
}

getLibrary("vaadin").registerField("datetime", "formsey-datetime-vaadin", "@formsey/fields-vaadin/DateTimeField")
