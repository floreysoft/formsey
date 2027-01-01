import { customField, getLibrary, Option } from '@formsey/core';
import { currencyOptions } from './currencies';
import { SelectField } from './SelectField';

/** `<formsey-currency>`, field type `currency`: Selects a currency. The value is the ISO 4217 code. */
@customField("formsey-currency")
export class CurrencyField extends SelectField {
  protected searchThreshold = 10

  protected get options(): Option[] {
    return currencyOptions()
  }
}

getLibrary("native").registerField("currency", "formsey-currency", "@formsey/fields-native/CurrencyField")
