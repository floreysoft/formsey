import { customField, getLibrary, LabeledField, ListFieldDefinition, Option } from '@formsey/core';
import { html, PropertyValues } from "lit";
import { state } from "lit/decorators.js";
import { ifDefined } from 'lit/directives/if-defined.js';
import { live } from 'lit/directives/live.js';
import { optionLabel, optionValue, popupStyle, renderOptions } from './helpers';
import './OptionField';
import { OptionSource } from './OptionSource';
import { PopupController } from './Popup';

/**
 * `<formsey-combobox>`, field type `combobox`: A text field that suggests
 * matching options. The value is the value of the chosen option or, if the text
 * does not match any option, the text itself. With a `source` the options are
 * loaded from the server as soon as the user types or opens them.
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
  private readonly source = new OptionSource(this)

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
    return this.source.matching(this.query, this.definition?.max)
  }

  /** Asks the source for the options again. Keeps the value. */
  public reload() {
    this.source.reset()
  }

  protected willUpdate(changedProperties: PropertyValues) {
    super.willUpdate(changedProperties)
    if (!this.definition) {
      return
    }
    this.source.update(this.definition)
    if (this.open) {
      this.source.request(this.query)
    }
    if (!this.isEmpty() && this.value !== this.textValue) {
      this.source.requestNames([this.value!])
    }
    if (!this.source.searching && this.text && this.value === this.text && this.textValue === this.text) {
      // The user was faster than the source
      const option = this.source.findLabel(this.text)
      if (option && optionValue(option) !== this.text) {
        this.updateComplete.then(() => this.recognise(option))
      }
    }
  }

  /** The entered text is the label of an option. */
  private recognise(option: Option) {
    if (this.value === this.text && this.text === optionLabel(option)) {
      this.textValue = optionValue(option)
      const editing = (this.getRootNode() as Document | ShadowRoot).activeElement === this.input
      editing ? this.edit(this.textValue) : this.commit(this.textValue)
    }
  }

  /** The text shown for the current value. */
  private get displayText(): string {
    if (this.value === undefined || this.value === null) {
      return ""
    }
    if (this.value === this.textValue) {
      return this.text
    }
    const option = this.source.find(this.value)
    return option ? optionLabel(option) : this.value
  }

  renderField() {
    if (this.definition) {
      const matches = this.open ? this.matchingOptions : []
      const popupId = this.elementId + "-popup"
      const optionId = (index: number) => `${this.elementId}-option-${index}`
      const name = typeof this.definition.label == "string" ? this.definition.label : this.accessibleName
      const { autofocus, readonly, required, disabled } = this.definition
      const state = this.open && matches.length == 0 ? this.source.render() : undefined
      const popup = state ? html`<div class="popup" id=${popupId} popover="manual" style=${popupStyle()} @mousedown=${(e: Event) => e.preventDefault()}>${state}</div>` : matches.length > 0 ? html`<div class="popup" id=${popupId} role="listbox" aria-label=${ifDefined(name)} popover="manual" style=${popupStyle()} @mousedown=${(e: Event) => e.preventDefault()}>${renderOptions(matches, popupId, (option, i) => html`<formsey-option passive hideCheckmark .tabbable=${false} .active=${i == this.active} .optionId=${optionId(i)} .query=${this.query} .definition=${{ icon: option.icon, label: optionLabel(option) } as any} .value=${optionValue(option) === this.value} .parentPath=${this.path()} @change=${(e: Event) => { e.stopPropagation(); this.select(option) }}></formsey-option>`)}</div>` : undefined
      return html`<input class="input" type="text" id=${this.controlId} name=${this.path()} role="combobox" aria-autocomplete="list" aria-expanded=${popup ? "true" : "false"} aria-controls=${ifDefined(popup ? popupId : undefined)} aria-activedescendant=${ifDefined(popup && matches[this.active] ? optionId(this.active) : undefined)} aria-label=${ifDefined(this.accessibleName)} aria-describedby=${ifDefined(this.describedBy)} aria-invalid=${ifDefined(this.ariaInvalidState)} autocomplete="off" placeholder=" " ?autofocus=${autofocus} ?readonly=${readonly} ?required=${required} ?disabled=${disabled} .value=${live(this.displayText)} @input=${this.inputted} @change=${this.changed} @keydown=${this.keyDown} @focus=${this.focused} @blur=${this.blurred}>${popup}`
    }
  }

  updated() {
    this.renderRoot.querySelector(".popup .active")?.scrollIntoView({ block: "nearest" })
    const options = this.renderRoot.querySelectorAll(".popup formsey-option")
    const { max } = this.definition || {}
    this.source.observe(max && options.length >= max ? undefined : options[options.length - 1])
  }

  protected inputted(e: Event) {
    super.inputted(e)
    this.query = this.text
    this.open = this.text !== "" && (!!this.definition?.source || this.matchingOptions.length > 0)
    this.active = 0
  }

  protected applyEvent(e: Event) {
    this.text = (<HTMLInputElement>e.currentTarget).value
    const option = this.source.findLabel(this.text)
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
        this.active = matches.length ? (this.active + (e.key == "ArrowDown" ? 1 : -1) + matches.length) % matches.length : 0
      } else {
        this.query = ""
        this.open = !!this.definition?.source || this.matchingOptions.length > 0
        this.active = Math.max(0, this.matchingOptions.findIndex(option => optionValue(option) === this.value))
      }
    } else if (e.key == "Enter" && this.open && matches[this.active] && !this.source.searching) {
      e.preventDefault()
      e.stopPropagation()
      this.select(matches[this.active])
    }
  }
}

getLibrary("native").registerField("combobox", "formsey-combobox", "@formsey/fields-native/ComboboxField")
