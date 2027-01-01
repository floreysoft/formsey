import { customField, getLibrary, Option } from '@formsey/core';
import { timezoneOptions } from './timezones';
import { SelectField } from './SelectField';

/** `<formsey-timezone>`, field type `timezone`: Selects an IANA time zone. */
@customField("formsey-timezone")
export class TimezoneField extends SelectField {
  protected searchThreshold = 10

  protected get options(): Option[] {
    return timezoneOptions()
  }
}

getLibrary("native").registerField("timezone", "formsey-timezone", "@formsey/fields-native/TimezoneField")
