import { customField, getLibrary, LabeledField, resolveIcon, ToggleFieldDefinition, translate } from '@formsey/core';
import { html } from "lit";
import { property } from "lit/decorators.js";
import { classMap } from "lit/directives/class-map.js";
import { ifDefined } from 'lit/directives/if-defined.js';
import { moveFocus } from './helpers';

/**
 * `<formsey-toggle>`, field type `toggle`: A group of buttons of which one is
 * selected. Unless the field is required, a click on the selected button clears
 * the value.
 */
@customField("formsey-toggle")
export class ToggleField extends LabeledField<ToggleFieldDefinition, string> {
  static group = true

  @property({ type: String })
  value: string | undefined

  renderField() {
    return html`<div role="group" aria-labelledby=${ifDefined(this.labelledBy)} aria-label=${ifDefined(this.accessibleName)} aria-describedby=${ifDefined(this.describedBy)} @keydown=${this.keyDown}>${this.definition?.buttons?.map(button => {
      const selected = button.name === this.value
      const name = button.text ? undefined : button.ariaLabel || button.tooltip || (typeof button.icon == "string" ? button.icon : button.name)
      return html`<button type="button" class=${classMap({ left: button.align == "left" })} title=${ifDefined(button.tooltip)} aria-label=${ifDefined(name)} aria-pressed=${selected ? "true" : "false"} ?selected=${selected} ?disabled=${this.locked || button.disabled} @click=${(e: Event) => this.select(e, button.name)} @focus=${this.focused} @blur=${this.blurred}>${resolveIcon(button.icon)}${button.text ? html`<span>${button.text}</span>` : undefined}</button>`
    })}</div>`
  }

  protected get requiredMessage() {
    return translate("formsey.requiredSelection")
  }

  private select(e: Event, value?: string) {
    e.stopPropagation()
    if (this.value !== value) {
      this.commit(value)
    } else if (!this.required) {
      this.commit(undefined)
    }
  }

  private keyDown(e: KeyboardEvent) {
    moveFocus(e, [...this.renderRoot.querySelectorAll("button")])
  }
}

getLibrary("native").registerField("toggle", "formsey-toggle", "@formsey/fields-native/ToggleField")
