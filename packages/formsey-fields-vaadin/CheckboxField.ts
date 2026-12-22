import { customField, getLibrary } from '@formsey/core';
import { CheckboxField as NativeCheckboxField } from '@formsey/fields-native/CheckboxField';
import '@vaadin/checkbox';
import { html, TemplateResult } from "lit";
import { live } from 'lit/directives/live.js';

/**
 * `<formsey-checkbox-vaadin>`, field types `checkbox` and `switch`: A checkbox
 * rendered with Vaadin web components.
 */
@customField("formsey-checkbox-vaadin")
export class CheckboxField extends NativeCheckboxField {
  static group = true

  /** The Vaadin component. */
  get component(): any {
    return this.renderRoot?.querySelector("vaadin-checkbox") || undefined
  }

  renderField(): TemplateResult<1> {
    const { controlLabel, indeterminate, autofocus } = this.definition!
    return html`<vaadin-checkbox .manualValidation=${true} .label=${controlLabel} .accessibleName=${controlLabel ? undefined : this.accessibleName} .accessibleNameRef=${controlLabel ? undefined : this.labelledBy} .name=${this.path()} .invalid=${!!this.error} .required=${this.required && !!controlLabel && !this.definition!.label} .disabled=${this.locked} ?autofocus=${autofocus} .indeterminate=${!!indeterminate} .checked=${live(!!this.value)} @change=${this.changed} @input=${this.inputted} @focusin=${this.focused} @focusout=${this.blurred}></vaadin-checkbox>`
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
getLibrary("vaadin").registerField("switch", "formsey-checkbox-vaadin", "@formsey/fields-vaadin/CheckboxField")
