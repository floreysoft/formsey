import { customField, getLibrary } from '@formsey/core';
import { openColorPicker, renderColorPicker } from '@formsey/fields-native/ColorField';
import { html, TemplateResult } from "lit";
import { StringField } from './StringField';

/**
 * `<formsey-color-material>`, field type `color`: A text field for a color
 * value combined with the native color picker. Enter opens the picker.
 */
@customField("formsey-color-material")
export class ColorField extends StringField {
  constructor() {
    super()
    this.addEventListener("keydown", e => openColorPicker(e, this.renderRoot))
  }

  protected renderSlots(): TemplateResult {
    return html`<div slot="trailing-icon" class="picker">${renderColorPicker(this.value, this.locked, this.changed, this.inputted)}</div>`
  }
}

getLibrary("material").registerField("color", "formsey-color-material", "@formsey/fields-material/ColorField")
