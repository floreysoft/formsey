import { customField, getLibrary, resolveIcon } from '@formsey/core';
import { CheckboxField as NativeCheckboxField } from '@formsey/fields-native/CheckboxField';
import '@material/web/checkbox/checkbox.js';
import { html, TemplateResult } from "lit";
import { ifDefined } from 'lit/directives/if-defined.js';
import { live } from 'lit/directives/live.js';

/**
 * `<formsey-checkbox-material>`, field type `checkbox`: A checkbox rendered
 * with Material Web components.
 */
@customField("formsey-checkbox-material")
export class CheckboxField extends NativeCheckboxField {
  static group = true

  /** The Material component. */
  get component(): HTMLElement | undefined {
    return this.renderRoot?.querySelector<HTMLElement>("#" + this.controlId) || undefined
  }

  renderField(): TemplateResult<1> {
    const icon = resolveIcon(this.definition?.icon)
    return html`<label class="control">${this.renderControl()}${icon ? html`<span class="oi">${icon}</span>` : undefined}${this.definition?.controlLabel}</label>`
  }

  protected renderControl(): TemplateResult {
    return html`<md-checkbox id=${this.controlId} touch-target="wrapper" data-aria-label=${ifDefined(this.controlName)} .name=${this.path()} .disabled=${this.locked} .indeterminate=${!!this.definition?.indeterminate} .checked=${live(!!this.value)} @change=${this.changed} @input=${this.inputted} @focusin=${this.focused} @focusout=${this.blurred}></md-checkbox>`
  }

  /** The label is outside of the shadow root of the component, so it needs a name of its own. */
  protected get controlName(): string | undefined {
    const { controlLabel, label } = this.definition || {}
    return controlLabel || (typeof label == "string" ? label : this.accessibleName)
  }

  protected focusControl(): boolean {
    this.component?.focus()
    return !!this.component && !this.locked
  }
}

getLibrary("material").registerField("checkbox", "formsey-checkbox-material", "@formsey/fields-material/CheckboxField")
