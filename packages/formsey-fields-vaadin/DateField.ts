import { customField, DateFieldDefinition, getLibrary, translate } from '@formsey/core';
import '@vaadin/date-picker';
import { PropertyValues } from "lit";
import { InputField } from './InputField';

/**
 * `<formsey-date-vaadin>`, field type `date`: A date field rendered with
 * Vaadin web components. The value is an ISO date string.
 */
@customField("formsey-date-vaadin")
export class DateField extends InputField<DateFieldDefinition, string> {
  protected get tag() {
    return "vaadin-date-picker"
  }

  protected updated(changedProperties: PropertyValues) {
    super.updated(changedProperties)
    Object.assign(this.component, this.limits)
  }

  /** The properties of the component that restrict the value. */
  protected get limits(): { [key: string]: any } {
    const { min, max } = this.definition || {}
    return { min, max }
  }

  /** The text typed into the picker is not a value yet. */
  protected inputted(e: Event) {
    e.stopPropagation()
  }

  /** The native input contains the localized text, so the picker has to validate. */
  validate(report: boolean): boolean {
    if (this.locked || !this.component) {
      return true
    }
    if (this.required && !this.value && !this.input?.value) {
      this.fail(this.requiredMessage, { valueMissing: true })
      return false
    }
    if (!this.component.checkValidity()) {
      this.fail(translate("formsey.invalidValue"), this.value ? { rangeUnderflow: true } : { badInput: true })
      return false
    }
    return true
  }
}

getLibrary("vaadin").registerField("date", "formsey-date-vaadin", "@formsey/fields-vaadin/DateField")
