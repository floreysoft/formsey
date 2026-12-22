import { customField, getLibrary } from '@formsey/core';
import { StringField } from './StringField';

/**
 * `<formsey-url-vaadin>`, field type `url`: A field for web addresses rendered
 * with Vaadin web components.
 */
@customField("formsey-url-vaadin")
export class URLField extends StringField {
  protected get type(): "url" {
    return "url"
  }
}

getLibrary("vaadin").registerField("url", "formsey-url-vaadin", "@formsey/fields-vaadin/URLField")
