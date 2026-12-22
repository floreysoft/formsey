import { customField, getLibrary, StringFieldDefinition } from '@formsey/core';
import { InputField } from './InputField';

/**
 * `<formsey-string-material>`, field type `string`: A single line text field
 * rendered with Material Web components.
 */
@customField("formsey-string-material")
export class StringField extends InputField<StringFieldDefinition, string> {
}

getLibrary("material").registerField("string", "formsey-string-material", "@formsey/fields-material/StringField")
