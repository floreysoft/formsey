import { customField, getLibrary, resolveIcon } from '@formsey/core';
import { ButtonField as NativeButtonField } from '@formsey/fields-native/ButtonField';
import '@vaadin/button';
import { html, TemplateResult } from "lit";
import { ifDefined } from 'lit/directives/if-defined.js';

/**
 * `<formsey-button-vaadin>`, field type `button`: A button rendered with
 * Vaadin web components.
 */
@customField("formsey-button-vaadin")
export class ButtonField extends NativeButtonField {
  get button(): HTMLElement | null {
    return this.renderRoot.querySelector<HTMLElement>("vaadin-button")
  }

  protected renderButton(): TemplateResult {
    const { text, theme, autofocus, icon, tooltip } = this.definition!
    const image = resolveIcon(icon)
    const variants = [theme == "primary" ? "primary" : "", text ? "" : "icon"].filter(Boolean).join(" ")
    return html`<vaadin-button theme=${ifDefined(variants || undefined)} aria-label=${ifDefined(this.accessibleName)} aria-describedby=${ifDefined(this.describedBy)} title=${ifDefined(tooltip)} ?autofocus=${autofocus} .disabled=${this.disabled} @click=${this.clicked} @focus=${this.focused} @blur=${this.blurred}>${image ? html`<span slot=${ifDefined(text ? "prefix" : undefined)} class="icon">${image}</span>` : undefined}${text}</vaadin-button>`
  }

  /** Vaadin buttons do not submit or reset a form. */
  protected clicked(e: Event) {
    super.clicked(e)
    this.triggerForm()
  }

  protected focusControl(): boolean {
    this.button?.focus()
    return !!this.button && !this.disabled
  }
}

getLibrary("vaadin").registerField("button", "formsey-button-vaadin", "@formsey/fields-vaadin/ButtonField")
