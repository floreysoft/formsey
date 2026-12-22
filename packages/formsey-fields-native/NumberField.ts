import { customField, getLibrary, NumberFieldDefinition } from '@formsey/core';
import { parseNumber } from './helpers';
import { InputField } from './InputField';

/**
 * `<formsey-number>`, field type `number`: Native number input. The value is a
 * number, or undefined if the field is empty.
 */
@customField("formsey-number")
export class NumberField extends InputField<NumberFieldDefinition, number> {
  protected applyEvent(e: Event) {
    this.value = parseNumber((<HTMLInputElement>e.currentTarget).value)
  }

  /** Keeps the text of the user, e.g. "1.0", as long as it stands for the current value. */
  protected displayValue(): string {
    const text = this.input?.value
    return text !== undefined && parseNumber(text) === this.value ? text : super.displayValue()
  }

  protected get type(): "number" | "range" {
    return "number"
  }
}

getLibrary("native").registerField("number", "formsey-number", "@formsey/fields-native/NumberField")
