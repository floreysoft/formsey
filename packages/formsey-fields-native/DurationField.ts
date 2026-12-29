import { createField, customField, DurationFieldDefinition, FieldChangeEvent, FieldInputEvent, getLibrary, LabeledField, NumberFieldDefinition, translate } from '@formsey/core';
import { html, PropertyValues } from "lit";
import { ifDefined } from 'lit/directives/if-defined.js';
import { formatDuration, parseDuration } from './helpers';
import './NumberField';

const UNITS = ["hours", "minutes", "seconds"]

/**
 * `<formsey-duration>`, field type `duration`: Hours, minutes and seconds. The
 * value is a text like `01:30:00`, or undefined if all of them are empty.
 */
@customField("formsey-duration")
export class DurationField extends LabeledField<DurationFieldDefinition, string> {
  static group = true

  /** Hours, minutes and seconds as entered. Those left out are not filled with zeros while the user is editing. */
  private parts: (number | undefined)[] = []
  /** The last value set by the user. */
  private emitted: string | undefined

  protected willUpdate(changedProperties: PropertyValues) {
    super.willUpdate(changedProperties)
    if (changedProperties.has("value") && this.value !== this.emitted) {
      this.parts = parseDuration(this.value)
      this.emitted = undefined
    }
  }

  renderField() {
    if (this.definition) {
      const { autofocus, disabled, readonly } = this.definition
      return html`<div class="du" role="group" aria-labelledby=${ifDefined(this.labelledBy)} aria-label=${ifDefined(this.accessibleName)} aria-describedby=${ifDefined(this.describedBy)}>
        ${UNITS.map((unit, i) => {
          const changed = (e: FieldChangeEvent<number | undefined> | FieldInputEvent<number | undefined>) => this.partChanged(e, i)
          const definition = { type: "number", label: translate("formsey.duration." + unit), min: 0, max: i == 0 ? undefined : 59, step: 1, autofocus: autofocus && i == 0, disabled, readonly } as NumberFieldDefinition
          return createField({ library: this.library, context: this.context, settings: this.settings, definition, value: this.parts[i], parentPath: this.path(), changeHandler: changed, inputHandler: changed, invalidHandler: stop })
        })}
      </div>`
    }
  }

  /** The units are above the inputs. */
  public get alignmentElement(): Element | undefined {
    return ([...this.nestedFields()][0] as LabeledField<any, any> | undefined)?.alignmentElement
  }

  validate(report: boolean): boolean {
    for (const part of this.nestedFields()) {
      if (!part.checkValidity()) {
        const error = part.errors?.get(part.path())
        this.fail(error?.validityMessage || "", error?.validityState)
        return false
      }
    }
    return super.validate(report)
  }

  private partChanged(e: FieldChangeEvent<number | undefined> | FieldInputEvent<number | undefined>, index: number) {
    e.stopPropagation()
    this.parts = UNITS.map((_, i) => i == index ? e.detail.value : this.parts[i])
    this.emitted = this.parts.some(part => part !== undefined) ? formatDuration(this.parts) : undefined
    e.type == "input" ? this.edit(this.emitted) : this.commit(this.emitted)
  }
}

function stop(e: Event) {
  e.stopPropagation()
}

getLibrary("native").registerField("duration", "formsey-duration", "@formsey/fields-native/DurationField")
