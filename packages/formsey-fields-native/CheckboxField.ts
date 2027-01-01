import { CheckboxFieldDefinition, customField, getIcon, getLibrary, LabeledField, resolveIcon, translate } from '@formsey/core';
import { html, TemplateResult } from "lit";
import { property } from "lit/decorators.js";
import { ifDefined } from 'lit/directives/if-defined.js';
import { live } from 'lit/directives/live.js';

/**
 * `<formsey-checkbox>`, field type `checkbox`: A single checkbox with a
 * boolean value. If it is required, it has to be checked.
 */
@customField("formsey-checkbox")
export class CheckboxField extends LabeledField<CheckboxFieldDefinition, boolean> {
  @property({ type: Boolean })
  value: boolean | undefined

  renderField(): TemplateResult | undefined {
    if (this.definition) {
      const icon = resolveIcon(this.definition.icon)
      return html`<label class="cfl">${this.renderInput()}<span class="b cm">${getIcon("Checkmark")}</span>${icon ? html`<span class="oi">${icon}</span>` : undefined}${this.definition.controlLabel ? html`<span class="cl">${this.definition.controlLabel}</span>` : undefined}</label>`;
    }
  }

  protected renderInput(role?: "switch"): TemplateResult {
    return html`<input class="hid" id=${this.controlId} type="checkbox" role=${ifDefined(role)} name=${this.path()} aria-label=${ifDefined(this.accessibleName)} aria-invalid=${ifDefined(this.ariaInvalidState)} aria-describedby=${ifDefined(this.describedBy)} ?autofocus=${this.definition?.autofocus} ?disabled=${this.disabled || this.definition?.readonly} ?required=${this.required} .indeterminate=${!!this.definition?.indeterminate} .checked=${live(!!this.value)} @focus=${this.focused} @blur=${this.blurred} @change=${this.changed} @input=${this.inputted}>`
  }

  protected get accessibleName(): string | undefined {
    return this.definition?.controlLabel ? undefined : super.accessibleName
  }

  protected applyEvent(e: Event) {
    this.value = (<HTMLInputElement>e.currentTarget).checked
  }

  protected isEmpty() {
    return !this.value
  }

  protected get requiredMessage() {
    return translate("formsey.requiredCheck")
  }
}

getLibrary("native").registerField("checkbox", "formsey-checkbox", "@formsey/fields-native/CheckboxField")
