import { customField, fieldTemplate, getLibrary, LabeledField, ListFieldDefinition, Resources, translate } from '@formsey/core';
import { isPlain, optionLabel, optionValue } from '@formsey/fields-native/helpers';
import '@formsey/fields-native/ListField';
import '@material/web/select/filled-select.js';
import type { MdFilledSelect } from '@material/web/select/filled-select.js';
import '@material/web/select/select-option.js';
import { html, PropertyValues, TemplateResult } from "lit";
import { ifDefined } from 'lit/directives/if-defined.js';
import { inputBox } from './InputField';

/**
 * `<formsey-list-material>`, field type `list`: A dropdown rendered with
 * Material Web components. Lists it cannot show use the native field, e.g.
 * with `multiselect`, a search or icons.
 */
@customField("formsey-list-material")
export class ListField extends LabeledField<ListFieldDefinition, string> {
  /** The Material component. */
  get component(): MdFilledSelect | undefined {
    return this.renderRoot?.querySelector<MdFilledSelect>("md-filled-select") || undefined
  }

  public get alignmentElement(): Element | undefined {
    return inputBox(this.component)
  }

  /** Labels with markup do not fit into the component and are shown above it. */
  protected render(): TemplateResult | undefined {
    return typeof this.definition?.label == "object" ? super.render() : html`${this.renderField()}${this.renderFooter()}`
  }

  protected renderFooter(): TemplateResult | undefined {
    return typeof this.definition?.helpText == "object" && !this.error ? super.renderFooter() : undefined
  }

  protected renderField(): TemplateResult {
    const { label, helpText, options = [], ariaLabel, name } = this.definition!
    return html`<md-filled-select id=${this.controlId} menu-positioning="popover" .label=${typeof label == "string" ? label : ""} data-aria-label=${ifDefined(typeof label == "string" ? undefined : ariaLabel || this.accessibleName || name)} .error=${!!this.error} .errorText=${this.error?.validityMessage ?? ""} .supportingText=${typeof helpText == "string" ? helpText : ""} .required=${this.required} .disabled=${this.locked} .name=${this.path()} @input=${this.ignored} @change=${this.changed} @focusin=${this.focused} @focusout=${this.blurred}>${options.map(option => html`<md-select-option .value=${optionValue(option)}><div slot="headline">${optionLabel(option)}</div></md-select-option>`)}</md-filled-select>`
  }

  protected updated(changedProperties: PropertyValues) {
    super.updated(changedProperties)
    this.select()
  }

  /** The component can only select an option once the options have been rendered. */
  private async select() {
    const component = this.component
    await component?.updateComplete
    if (component && component === this.component && component.value !== (this.value ?? "")) {
      if (this.value === undefined || this.value === null || this.value === "") {
        component.reset()
      } else {
        component.select(this.value)
      }
    }
  }

  protected get requiredMessage() {
    return translate("formsey.requiredSelection")
  }

  /** The component fires both events when an option has been selected. */
  private ignored(e: Event) {
    e.stopPropagation()
  }

  protected applyEvent(e: Event) {
    this.value = (<MdFilledSelect>e.currentTarget).value || undefined
  }

  protected focusControl(): boolean {
    this.component?.focus()
    return !!this.component && !this.locked
  }
}

const plain = fieldTemplate("formsey-list-material")
const native = fieldTemplate("formsey-list")

getLibrary("material").registerComponent("list", {
  importPath: "@formsey/fields-material/ListField",
  template: (resources: Resources<ListFieldDefinition, any>) => (isPlain(resources) ? plain : native)(resources)
})
