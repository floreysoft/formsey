import { customField, FieldDefinition, getLibrary, LabeledField } from '@formsey/core';
import { html } from "lit";

/**
 * `<formsey-template>`, field type `template`: Renders the `default` of its
 * definition, which may be a lit template.
 */
@customField("formsey-template")
export class TemplateField extends LabeledField<FieldDefinition, string> {
  static group = true

  protected applyDefault() {
    // The default is the content, not a value
  }

  renderField() {
    return html`${this.definition?.default}`
  }
}

getLibrary("native").registerField("template", "formsey-template", "@formsey/fields-native/TemplateField", { focusable: false })
