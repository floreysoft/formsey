import { customField, getLibrary, LabeledField, ListFieldDefinition, Option } from '@formsey/core';
import { html } from "lit";
import { state } from "lit/decorators.js";
import { ifDefined } from 'lit/directives/if-defined.js';
import { live } from 'lit/directives/live.js';
import { optionLabel, optionMatches, optionValue, popupStyle, renderOptions } from './helpers';
import './OptionField';
import { PopupController } from './Popup';

/**
 * `<formsey-combobox>`, field type `combobox`: A text field that suggests
 * matching options. The value is the value of the chosen option or, if the text
 * does not match any option, the text itself.
 */
@customField("formsey-combobox")
export class ComboboxField extends LabeledField<ListFieldDefinition, string> {
  @state()
  private open = false

  /** The text the options are filtered by. Empty if the user has not typed since the popup has been opened. */
  @state()
  private query = ""

  /** Index of the highlighted option. */
  @state()
  private active = -1

  /** The entered text and the value it stands for. */
  private text = ""
  private textValue: string | undefined

  constructor() {
    super()
    new PopupController(this, {
      isOpen: () => this.open,
      popup: () => this.renderRoot.querySelector<HTMLElement>(".popup"),
      anchor: () => this.input,
      close: () => this.open = false,
      matchWidth: true
    })
  }

  private get input(): HTMLInputElement | null {
    return this.renderRoot.querySelector<HTMLInputElement>("#" + this.controlId)
  }

  private get matchingOptions(): Option[] {
    return (this.definition?.options || []).filter(option => optionMatches(option, this.query)).slice(0, this.definition?.max || undefined)
  }

  /** The text shown for the current value. */
  private get displayText(): string {
    if (this.value === undefined || this.value === null) {
      return ""
    }
    if (this.value === this.textValue) {
      return this.text
    }
    const option = this.definition?.options?.find(option => optionValue(option) === this.value)
    return option ? optionLabel(option) : this.value
  }

  renderField() {
    if (this.definition) {
      const matches = this.open ? this.matchingOptions : []
      const popupId = this.elementId + "-popup"
      const optionId = (index: number) => `${this.elementId}-option-${index}`
      const name = typeof this.definition.label == "string" ? this.definition.label : this.accessibleName
      const { autofocus, readonly, required, disabled } = this.definition
      const popup = matches.length > 0 ? html`<div class="popup" id=${popupId} role="listbox" aria-label=${ifDefined(name)} popover="manual" style=${popupStyle()} @mousedown=${(e: Event) => e.preventDefault()}>${renderOptions(matches, popupId, (option, i) => html`<formsey-option passive hideCheckmark .tabbable=${false} .active=${i == this.active} .optionId=${optionId(i)} .query=${this.query} .definition=${{ icon: option.icon, label: optionLabel(option) } as any} .value=${optionValue(option) === this.value} .parentPath=${this.path()} @change=${(e: Event) => { e.stopPropagation(); this.select(option) }}></formsey-option>`)}</div>` : undefined
      return html`<input class="input" type="text" id=${this.controlId} name=${this.path()} role="combobox" aria-autocomplete="list" aria-expanded=${popup ? "true" : "false"} aria-controls=${ifDefined(popup ? popupId : undefined)} aria-activedescendant=${ifDefined(popup && matches[this.active] ? optionId(this.active) : undefined)} aria-label=${ifDefined(this.accessibleName)} aria-describedby=${ifDefined(this.describedBy)} aria-invalid=${ifDefined(this.ariaInvalidState)} autocomplete="off" ?autofocus=${autofocus} ?readonly=${readonly} ?required=${required} ?disabled=${disabled} .value=${live(this.displayText)} @input=${this.inputted} @change=${this.changed} @keydown=${this.keyDown} @focus=${this.focused} @blur=${this.blurred}>${popup}`
    }
  }

  updated() {
    this.renderRoot.querySelector(".popup .active")?.scrollIntoView({ block: "nearest" })
  }

  protected inputted(e: Event) {
    super.inputted(e)
    this.query = this.text
    this.open = this.text !== "" && this.matchingOptions.length > 0
    this.active = 0
  }

  protected applyEvent(e: Event) {
    this.text = (<HTMLInputElement>e.currentTarget).value
    const option = this.definition?.options?.find(option => optionLabel(option) === this.text)
    this.value = this.textValue = this.text === "" ? undefined : option ? optionValue(option) : this.text
  }

  private select(option: Option) {
    this.open = false
    this.text = optionLabel(option)
    this.textValue = optionValue(option)
    this.commit(this.textValue)
  }

  private keyDown(e: KeyboardEvent) {
    if (this.locked) {
      return
    }
    const matches = this.matchingOptions
    if (e.key == "ArrowDown" || e.key == "ArrowUp") {
      e.preventDefault()
      e.stopPropagation()
      if (this.open) {
        this.active = (this.active + (e.key == "ArrowDown" ? 1 : -1) + matches.length) % matches.length
      } else {
        this.query = ""
        this.open = this.matchingOptions.length > 0
        this.active = Math.max(0, this.matchingOptions.findIndex(option => optionValue(option) === this.value))
      }
    } else if (e.key == "Enter" && this.open && matches[this.active]) {
      e.preventDefault()
      e.stopPropagation()
      this.select(matches[this.active])
    }
  }
}

getLibrary("native").registerField("combobox", "formsey-combobox", "@formsey/fields-native/ComboboxField")
