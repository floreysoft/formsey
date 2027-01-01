import { customField, getLibrary } from '@formsey/core';
import { currencyOptions } from '@formsey/fields-native/currencies';
import { OptionsField } from './OptionsField';

/** `<formsey-currency-vaadin>`, field type `currency`: Selects a currency. The value is the ISO 4217 code. */
@customField("formsey-currency-vaadin")
export class CurrencyField extends OptionsField {
  protected get options() {
    return currencyOptions()
  }
}

getLibrary("vaadin").registerField("currency", "formsey-currency-vaadin", "@formsey/fields-vaadin/CurrencyField")
