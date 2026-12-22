import { customField, CurrencyFormatFieldDefinition, getLanguage, getLibrary } from '@formsey/core';
import { LabelField } from './LabelField';

/**
 * `<formsey-currencyformat>`, field type `currencyFormat`: Read only: displays the
 * value as an amount of money. Values that cannot be formatted are shown as they are.
 */
@customField("formsey-currencyformat")
export class CurrencyFormatField extends LabelField<CurrencyFormatFieldDefinition> {
  protected format(value: any) {
    if (isNaN(+value)) {
      return value
    }
    const { locale, currency, currencyDisplay, currencySign, useGrouping, signDisplay } = this.definition!
    return new Intl.NumberFormat(locale || getLanguage(), { style: currency ? "currency" : "decimal", currency, currencyDisplay, currencySign, useGrouping, signDisplay }).format(+value)
  }
}

getLibrary("native").registerField("currencyFormat", "formsey-currencyformat", "@formsey/fields-native/CurrencyFormatField", { focusable: false })
