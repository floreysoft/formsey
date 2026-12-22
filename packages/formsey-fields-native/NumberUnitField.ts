import { createField, customField, FieldChangeEvent, FieldInputEvent, getLibrary, LabeledField, NumberFieldDefinition, NumberUnitFieldDefinition, ToggleFieldDefinition, translate } from '@formsey/core';
import { html } from "lit";
import { ifDefined } from 'lit/directives/if-defined.js';
import './NumberField';
import './ToggleField';

/**
 * `<formsey-numberunit>`, field type `numberUnit`: A number field with a unit
 * toggle. The value is the number followed by the unit, e.g. `12px`. The first
 * unit is preselected.
 */
@customField("formsey-numberunit")
export class NumberUnitField extends LabeledField<NumberUnitFieldDefinition, string> {
  static group = true

  /** The unit chosen while there is no number yet. */
  private unit: string | undefined

  /** Splits the value into number and unit. */
  private parse(): { number: number | undefined, unit: string } {
    const units = (this.definition?.buttons || []).map(button => button.name || "").sort((a, b) => b.length - a.length)
    const text = this.value === undefined || this.value === null ? "" : String(this.value)
    const unit = units.find(unit => unit && text.endsWith(unit))
    const number = parseFloat(text)
    return { number: isNaN(number) ? undefined : number, unit: unit ?? this.unit ?? this.definition?.buttons?.[0]?.name ?? "" }
  }

  renderField() {
    if (this.definition) {
      const { min, max, step, buttons, autofocus, disabled, readonly, required, label } = this.definition
      const { number, unit } = this.parse()
      const numberDefinition = { type: "number", ariaLabel: typeof label == "string" ? label : this.accessibleName, min, max, step, autofocus, disabled, readonly, required } as NumberFieldDefinition
      return html`<div class="nu" role="group" aria-labelledby=${ifDefined(this.labelledBy)} aria-label=${ifDefined(this.accessibleName)} aria-describedby=${ifDefined(this.describedBy)}>
        ${createField({ library: this.library, context: this.context, settings: this.settings, definition: numberDefinition, value: number, parentPath: this.path(), changeHandler: this.numberChanged, inputHandler: this.numberChanged, invalidHandler: stop })}
        ${createField({ library: this.library, context: this.context, settings: this.settings, definition: { type: "toggle", ariaLabel: translate("formsey.unit"), buttons, disabled: this.locked, required: true } as ToggleFieldDefinition, value: unit, parentPath: this.path(), changeHandler: this.unitChanged })}
      </div>`
    }
  }

  validate(report: boolean): boolean {
    const number = this.nestedFields()[0]
    if (number && !number.checkValidity()) {
      const error = number.errors?.get(number.path())
      this.fail(error?.validityMessage || "", error?.validityState)
      return false
    }
    return super.validate(report)
  }

  private numberChanged(e: FieldChangeEvent<number | undefined> | FieldInputEvent<number | undefined>) {
    e.stopPropagation()
    const { unit } = this.parse()
    this.unit = unit
    const value = e.detail.value === undefined ? undefined : `${e.detail.value}${unit}`
    e.type == "input" ? this.edit(value) : this.commit(value)
  }

  private unitChanged(e: FieldChangeEvent<string>) {
    e.stopPropagation()
    const { number } = this.parse()
    this.unit = e.detail.value
    if (number === undefined) {
      this.requestUpdate()
    } else {
      this.commit(`${number}${this.unit}`)
    }
  }
}

function stop(e: Event) {
  e.stopPropagation()
}

getLibrary("native").registerField("numberUnit", "formsey-numberunit", "@formsey/fields-native/NumberUnitField")
