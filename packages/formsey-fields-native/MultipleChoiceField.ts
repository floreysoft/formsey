import { CheckboxesFieldDefinition, createField, customField, FieldChangeEvent, FieldInputEvent, getLibrary, LabeledField, Option, resolveIcon, StringFieldDefinition, translate } from '@formsey/core';
import { html, PropertyValues, TemplateResult } from "lit";
import { property } from "lit/decorators.js";
import { ifDefined } from 'lit/directives/if-defined.js';
import { live } from 'lit/directives/live.js';
import { optionLabel, optionValue } from './helpers';
import './StringField';

/**
 * `<formsey-multiple-choice>`, field type `multipleChoice`: A group of radio
 * buttons. The value is the selected option value. With `other` the user can
 * enter a text instead, which selects "Other".
 */
@customField("formsey-multiple-choice")
export class MultipleChoiceField extends LabeledField<CheckboxesFieldDefinition, string> {
  static group = true

  @property({ type: String })
  value: string | undefined

  /** True if "Other" is selected, even if no text has been entered yet. */
  private other = false
  /** The last value set by the user. */
  private emitted: string | undefined

  protected willUpdate(changedProperties: PropertyValues) {
    super.willUpdate(changedProperties)
    if (changedProperties.has("value") && this.value !== this.emitted) {
      this.other = false
    }
  }

  renderField() {
    if (this.definition) {
      const { options = [], layout, other } = this.definition
      const known = options.some(option => optionValue(option) === this.value)
      const otherSelected = !!other && (this.other || (!known && !!this.value))
      return html`<div role="radiogroup" aria-labelledby=${ifDefined(this.labelledBy)} aria-label=${ifDefined(this.accessibleName)} aria-describedby=${ifDefined(this.describedBy)} aria-invalid=${ifDefined(this.ariaInvalidState)} aria-required=${ifDefined(this.required || undefined)} class=${layout == "horizontal" ? "choices horizontal" : "choices"}>
        ${options.map((option, i) => html`<div>${this.renderRadio(optionLabel(option), !otherSelected && optionValue(option) === this.value, optionValue(option), e => this.select(e, optionValue(option)), option, i)}</div>`)}
        ${other ? html`<div class="other">${this.renderRadio(translate("formsey.other"), otherSelected, "", e => this.selectOther(e))}${createField({ library: this.library, context: this.context, settings: this.settings, definition: { type: "string", ariaLabel: translate("formsey.otherText"), disabled: this.locked } as StringFieldDefinition, value: otherSelected && !known ? this.value ?? "" : "", parentPath: this.path(), changeHandler: this.otherChanged, inputHandler: this.otherChanged })}</div>` : undefined}
      </div>`;
    }
  }

  /** Renders one radio button with its label. Overridden by other libraries. */
  protected renderRadio(label: string, checked: boolean, value: string, select: (e: Event) => void, option?: Option, index = 0): TemplateResult {
    const icon = resolveIcon(option?.icon)
    const { description } = option || {}
    // The whole label can be clicked, but the description is not a part of the name
    const id = `${this.elementId}-${index}`
    return html`<label><input class="hid" type="radio" name=${this.path() || this.elementId} value=${value} .checked=${live(checked)} ?disabled=${this.locked} aria-labelledby=${ifDefined(description ? id : undefined)} aria-describedby=${ifDefined(description ? id + "-description" : undefined)} @change=${select} @input=${this.ignored} @focus=${this.focused} @blur=${this.blurred}><span class="rb"><span class="r"></span></span>${icon ? html`<span class="oi">${icon}</span>` : undefined}<span class="rl">${description ? html`<span id=${id}>${label}</span><span class="od" id=${id + "-description"}>${description}</span>` : label}</span></label>`
  }

  /** The radio buttons, in document order. */
  protected get radios(): (HTMLElement & { checked: boolean })[] {
    return [...this.renderRoot.querySelectorAll<HTMLInputElement>("input[type=radio]")]
  }

  /** Only the change event of a radio button counts. */
  protected ignored(e: Event) {
    e.stopPropagation()
  }

  protected get requiredMessage() {
    return translate("formsey.requiredSelection")
  }

  protected focusControl(): boolean {
    const radios = this.radios
    const radio = radios.find(radio => radio.checked) || radios[0]
    radio?.focus()
    return !!radio && !this.locked
  }

  private select(e: Event, value: string) {
    e.stopPropagation()
    this.other = false
    this.publish(value)
  }

  private async selectOther(e: Event) {
    e.stopPropagation()
    this.other = true
    this.publish(undefined)
    await this.updateComplete
    this.nestedFields()[0]?.focusField()
  }

  private otherChanged(e: FieldChangeEvent<string> | FieldInputEvent<string>) {
    e.stopPropagation()
    this.other = true
    this.publish(e.detail.value || undefined, e.type == "input")
  }

  private publish(value: string | undefined, editing = false) {
    this.emitted = value
    editing ? this.edit(value) : this.commit(value)
    this.requestUpdate()
  }
}

getLibrary("native").registerField("multipleChoice", "formsey-multiple-choice", "@formsey/fields-native/MultipleChoiceField")
