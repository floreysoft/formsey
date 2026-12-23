import { createField, customField, findComponent, getLibrary, LabeledField, RepeatingFieldDefinition, toRecords } from '@formsey/core';
import { html } from "lit";
import './LabelField';

/**
 * `<formsey-repeating-section-renderer>`, field type
 * `repeatingSectionRenderer`: Read only rendering of the value of a repeating
 * section, used inside tables.
 */
@customField("formsey-repeating-section-renderer")
export class RepeatingSectionRenderer extends LabeledField<RepeatingFieldDefinition, any[]> {
  static group = true

  protected renderField() {
    const fields = this.definition?.fields?.filter(field => field.type && field.name) || []
    const entries = Array.isArray(this.value) ? toRecords(this.value, this.definition || {}) : []
    return html`<div>${entries.map(entry => html`<div>${fields.map(field => createField({ library: this.library, settings: this.settings, definition: { ...field, type: findComponent(field.type!, this.library)?.renderer || "label", name: undefined, default: undefined, label: undefined, helpText: undefined }, value: entry?.[field.name!] }))}</div>`)}</div>`
  }
}

getLibrary("native").registerField("repeatingSectionRenderer", "formsey-repeating-section-renderer", "@formsey/fields-native/RepeatingSectionRenderer", { focusable: false })
