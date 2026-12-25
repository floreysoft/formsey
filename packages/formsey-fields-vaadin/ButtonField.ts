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
    const { theme, autofocus, icon, iconPosition } = this.definition!
    const { text, busy, confirming } = this
    const image = resolveIcon(icon)
    const variants = [theme && theme != "default" || confirming ? "primary" : "", theme == "danger" || confirming ? "error" : theme == "warning" || theme == "success" ? theme : "", text ? "" : "icon"].filter(Boolean).join(" ")
    return html`<vaadin-button theme=${ifDefined(variants || undefined)} aria-label=${ifDefined(this.accessibleName)} aria-describedby=${ifDefined(this.describedBy)} aria-busy=${ifDefined(busy || undefined)} aria-haspopup=${ifDefined(this.menuItems ? "menu" : undefined)} aria-expanded=${ifDefined(this.menuItems ? this.menuOpen ? "true" : "false" : undefined)} title=${ifDefined(this.tooltip)} ?autofocus=${autofocus} .disabled=${this.disabled} @click=${this.clicked} @keydown=${this.keyDown} @focus=${this.focused} @blur=${this.blurred}>${image ? html`<span slot=${ifDefined(text ? iconPosition == "end" ? "suffix" : "prefix" : undefined)} class="icon">${image}</span>` : undefined}${text}</vaadin-button>${this.renderStatus()}`
  }

  /** Vaadin buttons do not submit or reset a form. */
  protected clicked(e: Event) {
    super.clicked(e)
    if (!e.defaultPrevented) {
      this.triggerForm()
    }
  }

  protected focusControl(): boolean {
    this.button?.focus()
    return !!this.button && !this.disabled
  }
}

getLibrary("vaadin").registerField("button", "formsey-button-vaadin", "@formsey/fields-vaadin/ButtonField")
