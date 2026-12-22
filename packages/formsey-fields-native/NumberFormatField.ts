import { customField, NumberFormatFieldDefinition, getLanguage, getLibrary } from '@formsey/core';
import { LabelField } from './LabelField';

/**
 * `<formsey-numberformat>`, field type `numberFormat`: Read only: displays the
 * value as a formatted number. Values that cannot be formatted are shown as they are.
 */
@customField("formsey-numberformat")
export class NumberFormatField extends LabelField<NumberFormatFieldDefinition> {
  protected format(value: any) {
    if (isNaN(+value)) {
      return value
    }
    const { locale, style, useGrouping, signDisplay } = this.definition!
    return new Intl.NumberFormat(locale || getLanguage(), { style, useGrouping, signDisplay }).format(+value)
  }
}

getLibrary("native").registerField("numberFormat", "formsey-numberformat", "@formsey/fields-native/NumberFormatField", { focusable: false })
