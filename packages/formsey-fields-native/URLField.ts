import { customField, getLibrary } from '@formsey/core';
import { StringField } from './StringField';

/** `<formsey-url>`, field type `url`: Text field that validates a URL. */
@customField("formsey-url")
export class URLField extends StringField {
  protected get type(): "url" {
    return "url"
  }
}

getLibrary("native").registerField("url", "formsey-url", "@formsey/fields-native/URLField")
