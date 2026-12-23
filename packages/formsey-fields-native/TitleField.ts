import { customField, Field, FieldDefinition, getLibrary, renderHelpText } from '@formsey/core';
import { html } from "lit";

/**
 * `<formsey-title>`, field type `title`: A heading with an optional
 * description. Has no value.
 */
@customField("formsey-title")
export class TitleField extends Field<FieldDefinition, void> {
  render() {
    return html`${this.definition?.label ? html`<div class="lfl" role="heading" aria-level="2">${this.definition.label}</div>` : undefined}${this.definition?.helpText ? html`<div class="lfht">${renderHelpText(this.definition)}</div>` : undefined}`
  }
}

getLibrary("native").registerField("title", "formsey-title", "@formsey/fields-native/TitleField", { focusable: false })
