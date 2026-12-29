import { customField, fieldTemplate, getLibrary, LabeledField, ListFieldDefinition, Resources, translate } from '@formsey/core';
import { isPlain, optionLabel, optionValue } from '@formsey/fields-native/helpers';
import '@formsey/fields-native/SelectField';
import '@vaadin/select';
import { html, TemplateResult } from "lit";
import { ifDefined } from 'lit/directives/if-defined.js';
import { live } from 'lit/directives/live.js';
import { inputBox } from './InputField';

/**
 * `<formsey-select-vaadin>`, field type `select`: A dropdown rendered with
 * Vaadin web components. If the options need more, e.g. a search or icons, the
 * native field is used.
 */
@customField("formsey-select-vaadin")
export class SelectField extends LabeledField<ListFieldDefinition, string> {
  /** The Vaadin component. */
  get component(): any {
    return this.renderRoot?.querySelector("vaadin-select") || undefined
  }

  public get alignmentElement(): Element | undefined {
    return inputBox(this.component)
  }

  protected render(): TemplateResult | undefined {
    return this.renderField()
  }

  protected renderField(): TemplateResult {
    const { label, helpText, options = [], autofocus, readonly } = this.definition!
    const items = options.map(option => ({ label: optionLabel(option), value: optionValue(option) }))
    return html`<vaadin-select id=${this.controlId} .manualValidation=${true} .label=${typeof label == "string" ? label : undefined} .accessibleName=${this.accessibleName} .helperText=${typeof helpText == "string" ? helpText : undefined} .errorMessage=${this.error?.validityMessage} .invalid=${!!this.error} .required=${this.required} .disabled=${this.disabled} .readonly=${!!readonly} .placeholder=${(<any>this.definition).placeholder} ?autofocus=${autofocus} name=${ifDefined(this.path() || undefined)} .items=${items} .value=${live(this.value ?? "")} @change=${this.changed} @focusin=${this.focused} @focusout=${this.blurred}>${typeof label == "object" ? html`<label slot="label">${label}</label>` : undefined}${typeof helpText == "object" ? html`<div slot="helper">${helpText}</div>` : undefined}</vaadin-select>`
  }

  protected get requiredMessage() {
    return translate("formsey.requiredSelection")
  }

  protected applyEvent(e: Event) {
    this.value = (<any>e.currentTarget).value || undefined
  }

  protected focusControl(): boolean {
    this.component?.focus()
    return !!this.component && !this.disabled
  }
}

const plain = fieldTemplate("formsey-select-vaadin")
const native = fieldTemplate("formsey-select")

getLibrary("vaadin").registerComponent("select", {
  importPath: "@formsey/fields-vaadin/SelectField",
  template: (resources: Resources<ListFieldDefinition, any>) => (isPlain(resources) ? plain : native)(resources)
})
