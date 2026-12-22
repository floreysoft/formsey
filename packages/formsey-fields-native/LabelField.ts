import { customField, getLibrary, LabeledField, LabelFieldDefinition } from '@formsey/core';
import { html } from "lit";
import { classMap } from 'lit/directives/class-map.js';

/**
 * `<formsey-label>`, field type `label`: Read only: displays the value as
 * text. Base class of the format fields, which override `format()`.
 */
@customField("formsey-label")
export class LabelField<T extends LabelFieldDefinition> extends LabeledField<T, any> {
  static group = true

  protected renderField() {
    const empty = this.value === undefined || this.value === null || this.value === ""
    return html`<div class="${classMap({ l: true, w: this.definition?.wrap == "wrap" })}"><span>${empty ? "" : this.format(this.value)}</span></div>`
  }

  /** Converts the value, which is never empty, to the displayed text. */
  protected format(value: any) {
    return value
  }
}

getLibrary("native").registerField("label", "formsey-label", "@formsey/fields-native/LabelField", { focusable: false })
