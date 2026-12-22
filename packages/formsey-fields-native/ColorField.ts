import { customField, getLibrary, translate } from '@formsey/core';
import { html, TemplateResult } from "lit";
import { ifDefined } from 'lit/directives/if-defined.js';
import { StringField } from './StringField';

export const ICON_COLOR_FIELD = html`<svg viewBox="2 2 20 20"><path d="M17.484 12q.609 0 1.055-.422t.445-1.078-.445-1.078-1.055-.422-1.055.422-.445 1.078.445 1.078 1.055.422zM14.484 8.016q.609 0 1.055-.445t.445-1.055-.445-1.055-1.055-.445-1.055.445-.445 1.055.445 1.055 1.055.445zM9.516 8.016q.609 0 1.055-.445t.445-1.055-.445-1.055-1.055-.445-1.055.445-.445 1.055.445 1.055 1.055.445zM6.516 12q.609 0 1.055-.422t.445-1.078-.445-1.078-1.055-.422-1.055.422-.445 1.078.445 1.078 1.055.422zM12 3q3.703 0 6.352 2.344t2.648 5.672q0 2.063-1.477 3.516t-3.539 1.453h-1.734q-.656 0-1.078.445t-.422 1.055q0 .516.375 .984t.375 1.031q0 .656-.422 1.078t-1.078.422q-3.75 0-6.375-2.625t-2.625-6.375 2.625-6.375 6.375-2.625z"></path></svg>`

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
