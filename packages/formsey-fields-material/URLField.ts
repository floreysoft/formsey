import { customField, getLibrary } from '@formsey/core';
import { StringField } from './StringField';

/**
 * `<formsey-url-material>`, field type `url`: A field for web addresses
 * rendered with Material Web components.
 */
@customField("formsey-url-material")
export class URLField extends StringField {
  protected get type(): "url" {
    return "url"
  }
}

getLibrary("material").registerField("url", "formsey-url-material", "@formsey/fields-material/URLField")
