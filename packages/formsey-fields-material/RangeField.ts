import { customField, getLibrary } from '@formsey/core';
import { parseNumber } from '@formsey/fields-native/helpers';
import { RangeField as NativeRangeField } from '@formsey/fields-native/RangeField';
import '@material/web/slider/slider.js';
import type { MdSlider } from '@material/web/slider/slider.js';
import { html, TemplateResult } from "lit";
import { ifDefined } from 'lit/directives/if-defined.js';
import { live } from 'lit/directives/live.js';

/**
 * `<formsey-range-material>`, field type `range`: A slider rendered with
 * Material Web components. Without a value the handle is in the middle, like
 * the one of the browser.
 */
@customField("formsey-range-material")
export class RangeField extends NativeRangeField {
  static group = true

  protected renderField(): TemplateResult {
    const { min, max, step, label, ariaLabel, name } = this.definition as any
    const [from, to] = [+(min ?? 0), +(max ?? 100)]
    return html`<md-slider id=${this.controlId} labeled data-aria-label=${ifDefined(typeof label == "string" ? label : ariaLabel || name)} .name=${this.path()} .min=${from} .max=${to} .step=${+(step ?? 1) || 1} .disabled=${this.locked} .value=${live(this.value ?? (from + to) / 2)} @input=${this.inputted} @change=${this.changed} @focusin=${this.focused} @focusout=${this.blurred}></md-slider>`
  }

  protected applyEvent(e: Event) {
    this.value = parseNumber(String((<MdSlider>e.currentTarget).value))
  }

  /** A slider always has a value that is allowed. */
  validate(): boolean {
    return true
  }
}

getLibrary("material").registerField("range", "formsey-range-material", "@formsey/fields-material/RangeField")
