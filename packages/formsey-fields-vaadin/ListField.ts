import { customField, fieldTemplate, getLibrary, LabeledField, ListFieldDefinition, Resources, translate } from '@formsey/core';
import { optionLabel, optionValue } from '@formsey/fields-native/helpers';
import '@formsey/fields-native/ListField';
import '@vaadin/combo-box';
import { html, TemplateResult } from "lit";
import { ifDefined } from 'lit/directives/if-defined.js';
import { live } from 'lit/directives/live.js';

/**
 * `<formsey-list-vaadin>`, field type `list`: A dropdown with search rendered
 * with Vaadin web components. Lists with `multiselect` use the native field.
 */
@customField("formsey-list-vaadin")
export class ListField extends LabeledField<ListFieldDefinition, string> {
  /** The Vaadin component. */
  get component(): any {
    return this.renderRoot?.querySelector("vaadin-combo-box") || undefined
  }

  protected render(): TemplateResult | undefined {
    return this.renderField()
  }

  protected renderField(): TemplateResult {
    const { label, helpText, options = [], autofocus, readonly } = this.definition!
    const items = options.map(option => ({ label: optionLabel(option), value: optionValue(option) }))
    return html`<vaadin-combo-box id=${this.controlId} item-label-path="label" item-value-path="value" .manualValidation=${true} .label=${typeof label == "string" ? label : undefined} .accessibleName=${this.accessibleName} .helperText=${typeof helpText == "string" ? helpText : undefined} .errorMessage=${this.error?.validityMessage} .invalid=${!!this.error} .required=${this.required} .disabled=${this.disabled} .readonly=${!!readonly} ?autofocus=${autofocus} name=${ifDefined(this.path() || undefined)} .items=${items} .value=${live(this.value ?? "")} @input=${this.typed} @change=${this.changed} @focusin=${this.focused} @focusout=${this.blurred}>${typeof label == "object" ? html`<label slot="label">${label}</label>` : undefined}${typeof helpText == "object" ? html`<div slot="helper">${helpText}</div>` : undefined}</vaadin-combo-box>`
  }

  protected get requiredMessage() {
    return translate("formsey.requiredSelection")
  }

  /** The text typed into the box only filters the options. */
  private typed(e: Event) {
    e.stopPropagation()
  }

  protected applyEvent(e: Event) {
    this.value = (<any>e.currentTarget).value || undefined
  }

  protected focusControl(): boolean {
    this.component?.focus()
    return !!this.component && !this.disabled
  }
}

const single = fieldTemplate("formsey-list-vaadin")
const multiple = fieldTemplate("formsey-list")

getLibrary("vaadin").registerComponent("list", {
  importPath: "@formsey/fields-vaadin/ListField",
  template: (resources: Resources<ListFieldDefinition, any>) => (resources.definition?.multiselect ? multiple : single)(resources)
})
