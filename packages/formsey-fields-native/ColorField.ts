import { customField, drawOutline, getLibrary, OUTLINES, translate } from '@formsey/core';
import { html, TemplateResult } from "lit";
import { ifDefined } from 'lit/directives/if-defined.js';
import { StringField } from './StringField';

export const ICON_COLOR_FIELD = drawOutline(OUTLINES.palette)

/** A color swatch that opens the native color picker, to be placed next to a text field. */
export function renderColorPicker(value: string | undefined, disabled: boolean, changed: (e: Event) => void, inputted: (e: Event) => void): TemplateResult {
  const style = value ? "background-color:" + value : undefined
  const color = /^#[0-9a-f]{6}$/i.test(value || "") ? value : "#ff0000"
  return html`<div class=${value ? 'cfp cfps' : 'cfp'} style=${ifDefined(style)}>${value ? undefined : ICON_COLOR_FIELD}<input type="color" aria-label=${translate("formsey.pickColor")} .value=${color} ?disabled=${disabled} @change=${changed} @input=${inputted} tabindex="-1"></div>`
}

/** Opens the color picker within `root` when the user presses Enter. */
export function openColorPicker(e: KeyboardEvent, root: ParentNode) {
  if (e.key == "Enter") {
    e.preventDefault()
    e.stopPropagation()
    root.querySelector<HTMLInputElement>("input[type='color']")?.click()
  }
}

/**
 * `<formsey-color>`, field type `color`: A text field for a color value
 * combined with the native color picker. Enter opens the picker.
 */
@customField("formsey-color")
export class ColorField extends StringField {
  protected renderField() {
    return html`<div class="cf" @keydown=${(e: KeyboardEvent) => openColorPicker(e, this.renderRoot)}>${super.renderField()}${renderColorPicker(this.value, this.locked, this.changed, this.inputted)}</div>`
  }
}

getLibrary("native").registerField("color", "formsey-color", "@formsey/fields-native/ColorField")
