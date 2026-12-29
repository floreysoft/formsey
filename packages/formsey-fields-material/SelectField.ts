import { customField, fieldTemplate, getLibrary, ListFieldDefinition, Resources } from '@formsey/core';
import { isPlain } from '@formsey/fields-native/helpers';
import '@formsey/fields-native/SelectField';
import { ListField } from './ListField';

/**
 * `<formsey-select-material>`, field type `select`: A dropdown rendered with
 * Material Web components. If the options need more, e.g. a search or icons,
 * the native field is used.
 */
@customField("formsey-select-material")
export class SelectField extends ListField {
}

const plain = fieldTemplate("formsey-select-material")
const native = fieldTemplate("formsey-select")

getLibrary("material").registerComponent("select", {
  importPath: "@formsey/fields-material/SelectField",
  template: (resources: Resources<ListFieldDefinition, any>) => (isPlain(resources) ? plain : native)(resources)
})
