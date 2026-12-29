import { InputFieldDefinition } from '@formsey/core';
import { InputField as NativeInputField } from '@formsey/fields-native/InputField';
import { PropertyValues, TemplateResult } from "lit";
import { ifDefined } from 'lit/directives/if-defined.js';
import { live } from 'lit/directives/live.js';
import { html, unsafeStatic } from 'lit/static-html.js';

/** The part of a Vaadin component between its label and its help text. */
export function inputBox(component: Element | undefined): Element | undefined {
  return component?.shadowRoot?.querySelector("[part~=input-field], #controls") || component
}

/**
 * Base class of the fields that wrap a Vaadin input component. The component
 * shows label, help text and error message itself. Vaadin puts a native input
 * into its light DOM, which is used for the validation like in the native
 * library.
 */
export abstract class InputField<T extends InputFieldDefinition, V> extends NativeInputField<T, V> {
  /** Tag of the Vaadin component. */
  protected abstract get tag(): string

  /** The Vaadin component. */
  get component(): any {
    return this.renderRoot?.querySelector("#" + this.controlId) || undefined
  }

  /** The native input within the Vaadin component. */
  get input(): HTMLInputElement | undefined {
    return this.component?.inputElement || undefined
  }

  public get alignmentElement(): Element | undefined {
    return inputBox(this.component)
  }

  protected render(): TemplateResult | undefined {
    return this.renderField()
  }

  protected renderField(): TemplateResult | undefined {
    const definition = this.definition as any
    const { label, helpText } = definition
    // A readonly value is not validated, so the component must not show errors on its own either
    return html`<${unsafeStatic(this.tag)} id=${this.controlId} .manualValidation=${true} .label=${typeof label == "string" ? label : undefined} .accessibleName=${this.accessibleName} .helperText=${typeof helpText == "string" ? helpText : undefined} .errorMessage=${this.error?.validityMessage} .invalid=${!!this.error} .required=${this.required} .disabled=${this.disabled} .readonly=${!!definition.readonly} ?autofocus=${definition.autofocus} .autoselect=${!!definition.autoselect} .name=${this.path()} .placeholder=${definition.placeholder} autocomplete=${ifDefined(definition.autocomplete)} .pattern=${definition.pattern} .minlength=${definition.minlength} .maxlength=${definition.maxlength} .value=${live(this.displayValue())} @input=${this.inputted} @change=${this.changed} @focusin=${this.focused} @focusout=${this.blurred}>${typeof label == "object" ? html`<label slot="label">${label}</label>` : undefined}${typeof helpText == "object" ? html`<div slot="helper">${helpText}</div>` : undefined}${this.renderSlots()}</${unsafeStatic(this.tag)}>`
  }

  /** Additional content of the component, e.g. a suffix. */
  protected renderSlots(): TemplateResult | undefined {
    return undefined
  }

  protected updated(changedProperties: PropertyValues) {
    super.updated(changedProperties)
    this.component?.updateComplete?.then(() => this.updateInput())
  }

  /** Passes on what the Vaadin component has no property for. */
  protected updateInput() {
    const { input, component } = this
    if (input && component.localName == "vaadin-text-field") {
      input.type = this.type
      for (const name of ["min", "max", "step"]) {
        const value = (<any>this.definition)?.[name]
        value === undefined || value === null ? input.removeAttribute(name) : input.setAttribute(name, value)
      }
    }
  }

  protected focusControl(): boolean {
    this.component?.focus()
    return !!this.component && !this.disabled
  }

  focus() {
    this.component?.focus()
  }
}
