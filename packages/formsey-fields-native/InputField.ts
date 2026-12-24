import { InputFieldDefinition, LabeledField, translate } from '@formsey/core';
import { html, nothing, TemplateResult } from "lit";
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

  /** The input, within a box together with the fixed texts if there are any. */
  protected renderField(): TemplateResult | undefined {
    const { prefix, suffix } = this.definition as any
    if (!this.affixes) {
      return this.renderInput(this.inputClassName)
    }
    const text = (text: string | undefined, id: string, name: string) => text ? html`<span class="fix ${name}" id=${id} @click=${() => this.focus()}>${text}</span>` : nothing
    return html`<div class="input ib">${text(prefix, this.prefixId, "prefix")}${this.renderInput()}${text(suffix, this.suffixId, "suffix")}</div>`
  }

  private readonly prefixId = `${this.elementId}-prefix`
  private readonly suffixId = `${this.elementId}-suffix`

  /** Whether there is a fixed text before or after the input. Overridden by inputs without a place for it. */
  protected get affixes(): boolean {
    const { prefix, suffix } = (this.definition || {}) as any
    return !!prefix || !!suffix
  }

  /** The fixed texts belong to the description of the input. */
  protected get describedBy(): string | undefined {
    const { prefix, suffix } = (this.definition || {}) as any
    const ids = this.affixes ? [prefix && this.prefixId, suffix && this.suffixId, super.describedBy] : [super.describedBy]
    return ids.filter(Boolean).join(" ") || undefined
  }

  protected renderInput(className = ""): TemplateResult {
    const definition = this.definition as any
    // The value comes last: ranges clamp it to the limits set before
    return html`<input id=${this.controlId} class=${className} type=${this.type} ?autofocus=${definition.autofocus} ?readonly=${definition.readonly} ?disabled=${definition.disabled} ?required=${definition.required} @input=${this.inputted} @change=${this.changed} @blur=${this.blurred} @focus=${this.focusReceived} name=${this.path()} aria-label=${ifDefined(this.accessibleName)} aria-invalid=${ifDefined(this.ariaInvalidState)} aria-describedby=${ifDefined(this.describedBy)} placeholder=${ifDefined(definition.placeholder)} autocomplete=${ifDefined(definition.autocomplete)} pattern=${ifDefined(definition.pattern)} minlength=${ifDefined(definition.minlength)} maxlength=${ifDefined(definition.maxlength)} min=${ifDefined(definition.min)} max=${ifDefined(definition.max)} step=${ifDefined(definition.step)} .value=${live(this.displayValue())}>`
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

  /**
   * Relies on the validation of the browser. Disabled and readonly controls are always valid. The messages are those of
   * the browser, unless there are texts for them, e.g. `formsey.validity.patternMismatch`.
   */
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
    const path = "formsey.validity." + (validityState.badInput ? "badInput" : Object.keys(validityState)[0])
    const message = translate(path)
    this.fail(message == path ? input.validationMessage : message, validityState)
    return false
  }

  protected get type(): "hidden" | "text" | "search" | "tel" | "url" | "email" | "password" | "date" | "month" | "week" | "time" | "datetime-local" | "number" | "range" | "color" {
    return "text"
  }

  protected get inputClassName() {
    return "input"
  }
}
