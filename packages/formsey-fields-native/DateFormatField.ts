import { customField, DateFormatFieldDefinition, getLanguage, getLibrary } from '@formsey/core';
import { LabelField } from './LabelField';

/**
 * `<formsey-dateformat>`, field type `dateFormat`: Read only: displays the
 * value as a formatted date. Values that cannot be formatted are shown as they are.
 */
@customField("formsey-dateformat")
export class DateFormatField extends LabelField<DateFormatFieldDefinition> {
  protected format(value: any) {
    const date = new Date(value)
    if (isNaN(date.getTime())) {
      return value
    }
    const { locale, dateStyle, timeStyle } = this.definition!
    // A date without a time is meant in the calendar of the reader, not in UTC
    const timeZone = typeof value == "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? "UTC" : undefined
    return new Intl.DateTimeFormat(locale || getLanguage(), { dateStyle, timeStyle, timeZone }).format(date)
  }
}

getLibrary("native").registerField("dateFormat", "formsey-dateformat", "@formsey/fields-native/DateFormatField", { focusable: false })
