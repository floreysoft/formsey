import { customField, getLibrary } from '@formsey/core';
import { parseNumber } from '@formsey/fields-native/helpers';
import { RangeField as NativeRangeField } from '@formsey/fields-native/RangeField';
import '@vaadin/slider';
import { html, TemplateResult } from "lit";
import { live } from 'lit/directives/live.js';
import { inputBox } from './InputField';

/**
 * `<formsey-range-vaadin>`, field type `range`: A slider rendered with Vaadin
 * web components. Without a value the handle is in the middle, like the one of
 * the browser.
 */
@customField("formsey-range-vaadin")
export class RangeField extends NativeRangeField {
  /** The Vaadin component. */
  get component(): any {
    return this.renderRoot?.querySelector("vaadin-slider") || undefined
  }

  public get alignmentElement(): Element | undefined {
    return inputBox(this.component)
  }

  protected render(): TemplateResult | undefined {
    return this.renderField()
  }

  protected renderField(): TemplateResult {
    const { label, helpText, readonly, min, max, step } = this.definition as any
    const [from, to] = [+(min ?? 0), +(max ?? 100)]
    return html`<vaadin-slider id=${this.controlId} .manualValidation=${true} .label=${typeof label == "string" ? label : undefined} .accessibleName=${this.accessibleName} .helperText=${typeof helpText == "string" ? helpText : undefined} .errorMessage=${this.error?.validityMessage} .invalid=${!!this.error} .required=${this.required} .disabled=${this.disabled} .readonly=${!!readonly} .min=${from} .max=${to} .step=${+(step ?? 1) || 1} .value=${live(this.value ?? (from + to) / 2)} @input=${this.inputted} @change=${this.changed} @focusin=${this.focused} @focusout=${this.blurred}>${typeof label == "object" ? html`<label slot="label">${label}</label>` : undefined}${typeof helpText == "object" ? html`<div slot="helper">${helpText}</div>` : undefined}</vaadin-slider>`
  }

  protected applyEvent(e: Event) {
    this.value = parseNumber(String((<any>e.currentTarget).value))
  }

  /** A slider always has a value that is allowed. */
  validate(): boolean {
    return true
  }

  protected focusControl(): boolean {
    this.component?.focus()
    return !!this.component && !this.disabled
  }

  focus() {
    this.component?.focus()
  }
}

getLibrary("vaadin").registerField("range", "formsey-range-vaadin", "@formsey/fields-vaadin/RangeField")
