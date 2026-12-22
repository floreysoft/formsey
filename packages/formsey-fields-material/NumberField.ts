import { customField, getLibrary, NumberFieldDefinition } from '@formsey/core';
import { parseNumber } from '@formsey/fields-native/helpers';
import { InputField } from './InputField';

/**
 * `<formsey-number-material>`, field type `number`: A number field rendered
 * with Material Web components. The value is a number, or undefined if the
 * field is empty.
 */
@customField("formsey-number-material")
export class NumberField extends InputField<NumberFieldDefinition, number> {
  protected get type(): "number" {
    return "number"
  }

  protected applyEvent(e: Event) {
    this.value = parseNumber((<HTMLInputElement>e.currentTarget).value)
  }

  /** Keeps the text of the user, e.g. "1.0", as long as it stands for the current value. */
  protected displayValue(): string {
    const text = this.input?.value
    return text !== undefined && parseNumber(text) === this.value ? text : super.displayValue()
  }
}

getLibrary("material").registerField("number", "formsey-number-material", "@formsey/fields-material/NumberField")
