import { customField, getLibrary } from '@formsey/core';
import { StringField } from './StringField';

/** `<formsey-search>`, field type `search`: Text field with `type="search"`. */
@customField("formsey-search")
export class SearchField extends StringField {
  protected get type(): "search" {
    return "search"
  }
}

getLibrary("native").registerField("search", "formsey-search", "@formsey/fields-native/SearchField")
