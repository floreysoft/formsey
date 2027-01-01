import { customField, getLibrary } from '@formsey/core';
import { CheckboxField as NativeCheckboxField } from '@formsey/fields-native/CheckboxField';
import '@vaadin/checkbox';
import { TemplateResult } from "lit";
import { live } from 'lit/directives/live.js';
import { html, unsafeStatic } from 'lit/static-html.js';

/**
 * `<formsey-checkbox-vaadin>`, field type `checkbox`: A checkbox rendered
 * with Vaadin web components.
 */
@customField("formsey-checkbox-vaadin")
export class CheckboxField extends NativeCheckboxField {
  static group = true

  /** Tag of the Vaadin component. */
  protected get tag(): string {
    return "vaadin-checkbox"
  }

  /** The Vaadin component. */
  get component(): any {
    return this.renderRoot?.querySelector(this.tag) || undefined
  }

  renderField(): TemplateResult {
    const { controlLabel, indeterminate, autofocus } = this.definition!
    return html`<${unsafeStatic(this.tag)} .manualValidation=${true} .label=${controlLabel} .accessibleName=${controlLabel ? undefined : this.accessibleName} .accessibleNameRef=${controlLabel ? undefined : this.labelledBy} .name=${this.path()} .invalid=${!!this.error} .required=${this.required && !!controlLabel && !this.definition!.label} .disabled=${this.locked} ?autofocus=${autofocus} .indeterminate=${!!indeterminate} .checked=${live(!!this.value)} @change=${this.changed} @input=${this.inputted} @focusin=${this.focused} @focusout=${this.blurred}></${unsafeStatic(this.tag)}>`
  }

  protected applyEvent(e: Event) {
    // The component takes over the state of its input after the event
    this.value = (<HTMLInputElement>e.target).checked
  }

  protected focusControl(): boolean {
    this.component?.focus()
    return !!this.component && !this.locked
  }
}

getLibrary("vaadin").registerField("checkbox", "formsey-checkbox-vaadin", "@formsey/fields-vaadin/CheckboxField")
