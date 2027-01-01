import { CheckboxesFieldDefinition, CheckboxFieldDefinition, createField, customField, FieldChangeEvent, FieldInputEvent, getLibrary, LabeledField, Option, StringFieldDefinition, translate } from '@formsey/core';
import { html, PropertyValues } from "lit";
import { classMap } from 'lit/directives/class-map.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import './CheckboxField';
import { optionLabel, optionValue } from './helpers';
import './StringField';

/**
 * `<formsey-checkboxes>`, field type `checkboxes`: A group of checkboxes. The
 * value is the list of the selected option values. With `other` the user can
 * add a text of their own, with `selectAll` select all options at once.
 */
@customField("formsey-checkboxes")
export class CheckboxesField extends LabeledField<CheckboxesFieldDefinition, string[]> {
  static group = true

  /** True if "Other" is checked, even if no text has been entered yet. */
  private other = false
  /** The last value set by the user. */
  private emitted: string | undefined

  private get values(): string[] {
    return Array.isArray(this.value) ? this.value : []
  }

  protected willUpdate(changedProperties: PropertyValues) {
    super.willUpdate(changedProperties)
    if (changedProperties.has("value") && JSON.stringify(this.value) !== this.emitted) {
      this.other = false
    }
  }

  renderField() {
    if (!this.definition) return
    const { options = [], layout, other, selectAll } = this.definition
    const selected = options.filter(option => this.values.includes(optionValue(option))).length
    const extras = this.extras
    const otherSelected = extras.length > 0 || this.other
    const checkbox = (label: string, checked: boolean, changeHandler: (e: FieldChangeEvent<boolean>) => void, indeterminate = false, option?: Option) => createField({ library: this.library, context: this.context, settings: this.settings, definition: { type: "checkbox", controlLabel: label, icon: option?.icon, helpText: option?.description, indeterminate, disabled: this.locked } as CheckboxFieldDefinition, value: checked, parentPath: this.path(), changeHandler, inputHandler: stop })
    const hasAll = selectAll && options.length > 1
    return html`<div role="group" aria-labelledby=${ifDefined(this.labelledBy)} aria-label=${ifDefined(this.accessibleName)} aria-describedby=${ifDefined(this.describedBy)} class=${classMap({ choices: true, horizontal: layout == "horizontal", withAll: !!hasAll })}>
      ${hasAll ? checkbox(translate("formsey.selectAll"), selected == options.length, e => this.toggleAll(e), selected > 0 && selected < options.length) : undefined}
      ${options.map(option => checkbox(optionLabel(option), this.values.includes(optionValue(option)), e => this.toggle(e, optionValue(option)), false, option))}
      ${other ? html`<div class="other">${checkbox(translate("formsey.other"), otherSelected, e => this.toggleOther(e))}${createField({ library: this.library, context: this.context, settings: this.settings, definition: { type: "string", ariaLabel: translate("formsey.otherText"), disabled: this.locked } as StringFieldDefinition, value: extras[0] ?? "", parentPath: this.path(), changeHandler: this.otherChanged, inputHandler: this.otherChanged })}</div>` : undefined}
    </div>`;
  }

  protected get requiredMessage() {
    return translate("formsey.requiredSelection")
  }

  /** The selected values that are not among the options. */
  private get extras(): string[] {
    const known = (this.definition?.options || []).map(optionValue)
    return this.values.filter(value => !known.includes(value))
  }

  private toggle(e: FieldChangeEvent<boolean>, value: string) {
    e.stopPropagation()
    this.publish(value, !!e.detail.value, this.extras)
  }

  private toggleAll(e: FieldChangeEvent<boolean>) {
    e.stopPropagation()
    this.publishAll([...e.detail.value ? (this.definition?.options || []).map(optionValue) : [], ...this.extras])
  }

  private async toggleOther(e: FieldChangeEvent<boolean>) {
    e.stopPropagation()
    this.other = !!e.detail.value
    this.publish(undefined, false, this.other ? this.extras : [])
    if (this.other) {
      await this.updateComplete
      const fields = this.nestedFields()
      fields[fields.length - 1]?.focusField()
    }
  }

  private otherChanged(e: FieldChangeEvent<string> | FieldInputEvent<string>) {
    e.stopPropagation()
    this.other = true
    const text = e.detail.value
    this.publish(undefined, false, [...text ? [text] : [], ...this.extras.slice(1)], e.type == "input")
  }

  /** Selects or deselects one option and publishes the new value in the order of the options. */
  private publish(changed: string | undefined, checked: boolean, extras: string[], editing = false) {
    const selected = (this.definition?.options || []).map(optionValue).filter(value => value === changed ? checked : this.values.includes(value))
    this.publishAll([...selected, ...extras], editing)
  }

  private publishAll(value: string[], editing = false) {
    this.emitted = JSON.stringify(value)
    editing ? this.edit(value) : this.commit(value)
    this.requestUpdate()
  }
}

function stop(e: Event) {
  e.stopPropagation()
}

getLibrary("native").registerField("checkboxes", "formsey-checkboxes", "@formsey/fields-native/CheckboxesField")
