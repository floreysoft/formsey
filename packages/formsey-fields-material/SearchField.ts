import { customField, getLibrary } from '@formsey/core';
import { StringField } from './StringField';

/**
 * `<formsey-search-material>`, field type `search`: A search field
 * rendered with Material Web components.
 */
@customField("formsey-search-material")
export class SearchField extends StringField {
  protected get type(): "search" {
    return "search"
  }
}

getLibrary("material").registerField("search", "formsey-search-material", "@formsey/fields-material/SearchField")
