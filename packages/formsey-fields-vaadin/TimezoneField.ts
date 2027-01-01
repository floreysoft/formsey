import { customField, getLibrary } from '@formsey/core';
import { timezoneOptions } from '@formsey/fields-native/timezones';
import { OptionsField } from './OptionsField';

/** `<formsey-timezone-vaadin>`, field type `timezone`: Selects an IANA time zone. */
@customField("formsey-timezone-vaadin")
export class TimezoneField extends OptionsField {
  protected get options() {
    return timezoneOptions()
  }
}

getLibrary("vaadin").registerField("timezone", "formsey-timezone-vaadin", "@formsey/fields-vaadin/TimezoneField")
