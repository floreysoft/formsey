import { customField, getLibrary } from '@formsey/core';
import { openColorPicker, renderColorPicker } from '@formsey/fields-native/ColorField';
import { html, TemplateResult } from "lit";
import { StringField } from './StringField';

/**
 * `<formsey-color-vaadin>`, field type `color`: A text field for a color value
 * combined with the native color picker. Enter opens the picker.
 */
@customField("formsey-color-vaadin")
export class ColorField extends StringField {
  constructor() {
    super()
    this.addEventListener("keydown", e => openColorPicker(e, this.renderRoot))
  }

  protected renderSlots(): TemplateResult {
    return html`<div slot="suffix" class="picker">${renderColorPicker(this.value, this.locked, this.changed, this.inputted)}</div>`
  }
}

getLibrary("vaadin").registerField("color", "formsey-color-vaadin", "@formsey/fields-vaadin/ColorField")
