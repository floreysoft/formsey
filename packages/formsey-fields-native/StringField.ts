import { customField, getLibrary, StringFieldDefinition } from '@formsey/core';
import { InputField } from './InputField';

/** `<formsey-string>`, field type `string`: Single line text field. */
@customField("formsey-string")
export class StringField extends InputField<StringFieldDefinition, string> {
  protected get type(): "text" | "search" | "tel" | "url" | "email" | "password" {
    return "text"
  }
}

getLibrary("native").registerField("string", "formsey-string", "@formsey/fields-native/StringField")
