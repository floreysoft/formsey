import { customField, getLibrary, NumberFieldDefinition } from '@formsey/core';
import { parseNumber } from '@formsey/fields-native/helpers';
import '@vaadin/number-field';
import { InputField } from './InputField';

/**
 * `<formsey-number-vaadin>`, field type `number`: A number field rendered with
 * Vaadin web components. The value is a number, or undefined if the field is
 * empty.
 */
@customField("formsey-number-vaadin")
export class NumberField extends InputField<NumberFieldDefinition, number> {
  protected get tag() {
    return "vaadin-number-field"
  }

  protected updateInput() {
    super.updateInput()
    const { min, max, step } = this.definition || {}
    Object.assign(this.component, { min, max, step, stepButtonsVisible: true })
  }

  protected applyEvent(e: Event) {
    this.value = parseNumber((<HTMLInputElement>e.currentTarget).value)
  }

  /** Keeps the text of the user, e.g. "1.0", as long as it stands for the current value. */
  protected displayValue(): string {
    const text = this.component?.value
    return text !== undefined && parseNumber(text) === this.value ? text : super.displayValue()
  }
}

getLibrary("vaadin").registerField("number", "formsey-number-vaadin", "@formsey/fields-vaadin/NumberField")
