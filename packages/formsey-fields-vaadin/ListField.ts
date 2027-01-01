import { customField, fieldTemplate, getLibrary, LabeledField, ListFieldDefinition, Option, Resources, translate } from '@formsey/core';
import { isPlain, optionLabel, optionValue } from '@formsey/fields-native/helpers';
import '@formsey/fields-native/ListField';
import '@vaadin/combo-box';
import { html, TemplateResult } from "lit";
import { ifDefined } from 'lit/directives/if-defined.js';
import { live } from 'lit/directives/live.js';
import { inputBox } from './InputField';

/** The options as the component needs them. */
export const toItems = (options: Option[]) => options.map(option => ({ label: optionLabel(option), value: optionValue(option) }))

/**
 * `<formsey-list-vaadin>`, field type `list`: A dropdown with search rendered
 * with Vaadin web components. Lists it cannot show use the native field, e.g.
 * with `multiselect`, a `source` or icons.
 */
@customField("formsey-list-vaadin")
export class ListField extends LabeledField<ListFieldDefinition, string> {
  /** The Vaadin component. */
  get component(): any {
    return this.renderRoot?.querySelector("vaadin-combo-box") || undefined
  }

  public get alignmentElement(): Element | undefined {
    return inputBox(this.component)
  }

  /** What the component shows. Overridden by fields with a fixed set of options. */
  protected get items(): { label: string, value: string }[] {
    return toItems(this.definition!.options || [])
  }

  protected render(): TemplateResult | undefined {
    return this.renderField()
  }

  protected renderField(): TemplateResult {
    const { label, helpText, autofocus, readonly } = this.definition!
    return html`<vaadin-combo-box id=${this.controlId} item-label-path="label" item-value-path="value" .manualValidation=${true} .label=${typeof label == "string" ? label : undefined} .accessibleName=${this.accessibleName} .helperText=${typeof helpText == "string" ? helpText : undefined} .errorMessage=${this.error?.validityMessage} .invalid=${!!this.error} .required=${this.required} .disabled=${this.disabled} .readonly=${!!readonly} ?autofocus=${autofocus} name=${ifDefined(this.path() || undefined)} .items=${this.items} .value=${live(this.value ?? "")} @input=${this.typed} @change=${this.changed} @focusin=${this.focused} @focusout=${this.blurred}>${typeof label == "object" ? html`<label slot="label">${label}</label>` : undefined}${typeof helpText == "object" ? html`<div slot="helper">${helpText}</div>` : undefined}</vaadin-combo-box>`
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

const plain = fieldTemplate("formsey-list-vaadin")
const native = fieldTemplate("formsey-list")

/** The component has a search. */
function withoutSearch(resources: Resources<ListFieldDefinition, any>): Resources<ListFieldDefinition, any> {
  return { ...resources, definition: resources.definition && { ...resources.definition, searchThreshold: undefined } }
}

getLibrary("vaadin").registerComponent("list", {
  importPath: "@formsey/fields-vaadin/ListField",
  template: (resources: Resources<ListFieldDefinition, any>) => (isPlain(withoutSearch(resources)) ? plain : native)(resources)
})
