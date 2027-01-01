import { customField, getLibrary } from '@formsey/core';
import { localeOptions } from '@formsey/fields-native/locales';
import { OptionsField } from './OptionsField';

/** `<formsey-locale-vaadin>`, field type `locale`: Selects a locale. The value is the language tag. */
@customField("formsey-locale-vaadin")
export class LocaleField extends OptionsField {
  protected get options() {
    return localeOptions()
  }
}

getLibrary("vaadin").registerField("locale", "formsey-locale-vaadin", "@formsey/fields-vaadin/LocaleField")
