import { customField, getLibrary, LabeledField, ScaleFieldDefinition, translate } from '@formsey/core';
import { html } from "lit";
import { ifDefined } from 'lit/directives/if-defined.js';
import { live } from 'lit/directives/live.js';

/**
 * `<formsey-scale>`, field type `scale`: A row of radio buttons to rate
 * something, e.g. from 1 to 5. The value is the selected number.
 */
@customField("formsey-scale")
export class ScaleField extends LabeledField<ScaleFieldDefinition, number> {
  static group = true

  renderField() {
    if (this.definition) {
      const { min = 1, max = 5, minLabel, maxLabel } = this.definition
      const numbers = Array.from({ length: Math.max(max - min + 1, 0) }, (_, i) => min + i)
      return html`<div class="sc" role="radiogroup" aria-labelledby=${ifDefined(this.labelledBy)} aria-label=${ifDefined(this.accessibleName)} aria-describedby=${ifDefined(this.describedBy)} aria-invalid=${ifDefined(this.ariaInvalidState)} aria-required=${ifDefined(this.required || undefined)}>
        ${minLabel ? html`<span class="end" aria-hidden="true">${minLabel}</span>` : undefined}
        ${numbers.map(number => this.renderNumber(number, number == min ? minLabel : number == max ? maxLabel : undefined))}
        ${maxLabel ? html`<span class="end" aria-hidden="true">${maxLabel}</span>` : undefined}
      </div>`
    }
  }

  /** The numbers are above the radio buttons. */
  public get alignmentElement(): Element | undefined {
    return this.renderRoot.querySelector(".rb") || undefined
  }

  /** Renders one radio button. The descriptions of the ends are part of its name. */
  protected renderNumber(number: number, description: string | undefined) {
    return html`<label><span>${number}</span><input class="hid" type="radio" name=${this.path() || this.elementId} value=${number} aria-label=${ifDefined(description ? `${number}, ${description}` : undefined)} .checked=${live(this.value === number)} ?disabled=${this.locked} @change=${(e: Event) => this.select(e, number)} @input=${this.ignored} @focus=${this.focused} @blur=${this.blurred}><span class="rb"><span class="r"></span></span></label>`
  }

  /** Only the change event of a radio button counts. */
  protected ignored(e: Event) {
    e.stopPropagation()
  }

  protected get requiredMessage() {
    return translate("formsey.requiredSelection")
  }

  protected focusControl(): boolean {
    const radios = [...this.renderRoot.querySelectorAll<HTMLInputElement>("input")]
    const radio = radios.find(radio => radio.checked) || radios[0]
    radio?.focus()
    return !!radio && !this.locked
  }

  private select(e: Event, value: number) {
    e.stopPropagation()
    this.commit(value)
  }
}

getLibrary("native").registerField("scale", "formsey-scale", "@formsey/fields-native/ScaleField")
