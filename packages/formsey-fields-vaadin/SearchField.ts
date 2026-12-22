import { customField, getLibrary } from '@formsey/core';
import { StringField } from './StringField';

/**
 * `<formsey-search-vaadin>`, field type `search`: A search field rendered with
 * Vaadin web components.
 */
@customField("formsey-search-vaadin")
export class SearchField extends StringField {
  protected get type(): "search" {
    return "search"
  }
}

getLibrary("vaadin").registerField("search", "formsey-search-vaadin", "@formsey/fields-vaadin/SearchField")
