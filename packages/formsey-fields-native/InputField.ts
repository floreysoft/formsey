import { InputFieldDefinition, LabeledField } from '@formsey/core';
import { html, TemplateResult } from "lit";
import { property } from "lit/decorators.js";
import { ifDefined } from 'lit/directives/if-defined.js';
import { live } from 'lit/directives/live.js';

/**
 * Base class for all fields that wrap a native `<input>` or `<textarea>`
 * element. Subclasses choose the input type by overriding `type` and inherit
 * validation, focus handling and the event translation.
 */
export class InputField<T extends InputFieldDefinition, V> extends LabeledField<T, V> {
  @property({ type: String })
  value: any;

  /** The native control. */
  get input(): HTMLInputElement | undefined {
    return this.renderRoot?.querySelector<HTMLInputElement>("#" + this.controlId) || undefined
  }

  protected renderField(): TemplateResult | undefined {
    const definition = this.definition as any
    // The value comes last: ranges clamp it to the limits set before
    return html`<input id=${this.controlId} class=${this.inputClassName} type=${this.type} ?autofocus=${definition.autofocus} ?readonly=${definition.readonly} ?disabled=${definition.disabled} ?required=${definition.required} @input=${this.inputted} @change=${this.changed} @blur=${this.blurred} @focus=${this.focusReceived} name=${this.path()} aria-label=${ifDefined(this.accessibleName)} aria-invalid=${ifDefined(this.ariaInvalidState)} aria-describedby=${ifDefined(this.describedBy)} placeholder=${ifDefined(definition.placeholder)} autocomplete=${ifDefined(definition.autocomplete)} pattern=${ifDefined(definition.pattern)} minlength=${ifDefined(definition.minlength)} maxlength=${ifDefined(definition.maxlength)} min=${ifDefined(definition.min)} max=${ifDefined(definition.max)} step=${ifDefined(definition.step)} .value=${live(this.displayValue())}>`
  }

  /** The value as shown in the native control. */
  protected displayValue(): string {
    return this.value === undefined || this.value === null ? "" : String(this.value)
  }

  protected focusReceived(e: Event) {
    if ((<any>this.definition)?.autoselect) {
      this.input?.select()
    }
    this.focused(e)
  }

  protected focusControl(): boolean {
    this.input?.focus()
    return !!this.input && !this.disabled
  }

  focus() {
    this.input?.focus()
  }

  /** Relies on the validation of the browser. Disabled and readonly controls are always valid. */
  validate(report: boolean) {
    const input = this.input
    if (!input || !input.willValidate || input.validity.valid) {
      return true
    }
    const validityState: { [key: string]: boolean } = {}
    for (const key in input.validity) {
      if ((<any>input.validity)[key]) {
        validityState[key] = true
      }
    }
    this.fail(input.validationMessage, validityState)
    return false
  }

  protected get type(): "hidden" | "text" | "search" | "tel" | "url" | "email" | "password" | "date" | "month" | "week" | "time" | "datetime-local" | "number" | "range" | "color" {
    return "text"
  }

  protected get inputClassName() {
    return "input"
  }
}
