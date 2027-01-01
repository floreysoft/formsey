import { customField, getLibrary, Option } from '@formsey/core';
import { localeOptions } from './locales';
import { SelectField } from './SelectField';

/** `<formsey-locale>`, field type `locale`: Selects a locale. The value is the language tag, e.g. `en-US`. */
@customField("formsey-locale")
export class LocaleField extends SelectField {
  protected searchThreshold = 10

  protected get options(): Option[] {
    return localeOptions()
  }
}

getLibrary("native").registerField("locale", "formsey-locale", "@formsey/fields-native/LocaleField")
