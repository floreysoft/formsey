import { customField, getLibrary } from '@formsey/core';
import { NumberField } from './NumberField';

/** `<formsey-range>`, field type `range`: Native range slider. */
@customField("formsey-range")
export class RangeField extends NumberField {
  protected get type(): "range" {
    return "range"
  }

  /** There is no place for fixed texts. */
  protected get affixes(): boolean {
    return false
  }

  protected get inputClassName() {
    return "input range"
  }
}

getLibrary("native").registerField("range", "formsey-range", "@formsey/fields-native/RangeField")
