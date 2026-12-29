import { InputFieldDefinition } from '@formsey/core';
import { InputField as NativeInputField } from '@formsey/fields-native/InputField';
import '@material/web/textfield/filled-text-field.js';
import { html, TemplateResult } from "lit";
import { ifDefined } from 'lit/directives/if-defined.js';
import { live } from 'lit/directives/live.js';

/** The box of a text field or dropdown of Material Web, without the texts below it. */
export function inputBox(component: Element | undefined | null): Element | undefined {
  return component?.shadowRoot?.querySelector(".field")?.shadowRoot?.querySelector(".container-overflow") || component || undefined
}

/**
 * Base class of the fields that wrap the filled text field of Material Web. It
 * shows label, help text and error message itself and provides the validity
 * state of its native input.
 */
export class InputField<T extends InputFieldDefinition, V> extends NativeInputField<T, V> {
  public get alignmentElement(): Element | undefined {
    return inputBox(this.renderRoot?.querySelector("md-filled-text-field"))
  }

  /** Labels with markup do not fit into the component and are shown above it. */
  protected render(): TemplateResult | undefined {
    return typeof this.definition?.label == "object" ? super.render() : html`${this.renderField()}${this.renderHelp()}`
  }

  /** Help texts with markup are shown below the component. */
  protected renderHelp(): TemplateResult | undefined {
    return typeof this.definition?.helpText == "object" && !this.error ? this.renderFooter() : undefined
  }

  protected renderFooter(): TemplateResult | undefined {
    return typeof this.definition?.helpText == "object" && !this.error ? super.renderFooter() : undefined
  }

  protected renderField(): TemplateResult | undefined {
    const definition = this.definition as any
    const { label, helpText } = definition
    return html`<md-filled-text-field id=${this.controlId} .type=${this.type} .label=${typeof label == "string" ? label : ""} data-aria-label=${ifDefined(typeof label == "string" ? undefined : definition.ariaLabel || this.accessibleName || definition.name)} .error=${!!this.error} .errorText=${this.error?.validityMessage ?? ""} .supportingText=${typeof helpText == "string" ? helpText : ""} .required=${this.required} .disabled=${this.disabled} .readOnly=${!!definition.readonly} ?autofocus=${definition.autofocus} .name=${this.path()} .placeholder=${definition.placeholder ?? ""} .prefixText=${this.affixes ? definition.prefix ?? "" : ""} .suffixText=${this.affixes ? definition.suffix ?? "" : ""} autocomplete=${ifDefined(definition.autocomplete)} .rows=${this.rows} .pattern=${definition.pattern ?? ""} .minLength=${definition.minlength ?? -1} .maxLength=${definition.maxlength ?? -1} .min=${String(definition.min ?? "")} .max=${String(definition.max ?? "")} .step=${String(definition.step ?? "")} .value=${live(this.displayValue())} @input=${this.inputted} @change=${this.changed} @focusin=${this.focusReceived} @focusout=${this.blurred}>${this.renderSlots()}</md-filled-text-field>`
  }

  /** Number of rows of a multi line text field. */
  protected get rows(): number {
    return 3
  }

  /** Additional content of the component, e.g. a trailing icon. */
  protected renderSlots(): TemplateResult | undefined {
    return undefined
  }
}
