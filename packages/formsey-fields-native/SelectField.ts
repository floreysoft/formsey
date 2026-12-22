import { createField, customField, FieldChangeEvent, getLibrary, LabeledField, ListFieldDefinition, Option, resolveIcon, translate } from '@formsey/core';
import { html } from "lit";
import { state } from "lit/decorators.js";
import { ifDefined } from 'lit/directives/if-defined.js';
import { optionLabel, optionValue, popupStyle } from './helpers';
import './ListField';
import { PopupController } from './Popup';

export const ICON_EXPAND = html`<svg class="chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 5.5l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.5"></path></svg>`

/**
 * `<formsey-select>`, field type `select`: A dropdown: a button showing the
 * selected option that opens the list of options.
 */
@customField("formsey-select")
export class SelectField extends LabeledField<ListFieldDefinition, string> {
  @state()
  protected open = false

  /** Number of options above which a search box is shown, unless set in the definition. */
  protected searchThreshold: number | undefined

  constructor() {
    super()
    new PopupController(this, {
      isOpen: () => this.open,
      popup: () => this.renderRoot.querySelector<HTMLElement>(".popup"),
      anchor: () => this.trigger,
      close: restoreFocus => this.close(restoreFocus),
      matchWidth: true
    })
  }

  /** The options to choose from. Overridden by fields with a fixed set of options. */
  protected get options(): Option[] {
    return this.definition?.options || []
  }

  private get trigger(): HTMLButtonElement | null {
    return this.renderRoot.querySelector<HTMLButtonElement>("#" + this.controlId)
  }

  renderField() {
    if (!this.definition) return
    const selected = this.options.find(option => optionValue(option) === this.value)
    // A value without an option is shown as it is, so that it does not get lost unnoticed
    const text = selected ? optionLabel(selected) : this.value ?? ""
    const popupId = this.elementId + "-popup"
    return html`<button type="button" class="left trigger" id=${this.controlId} role="combobox" aria-haspopup="listbox" aria-expanded=${this.open ? "true" : "false"} aria-controls=${ifDefined(this.open ? popupId : undefined)} aria-label=${ifDefined(this.accessibleName)} aria-describedby=${ifDefined(this.describedBy)} aria-invalid=${ifDefined(this.ariaInvalidState)} aria-required=${ifDefined(this.required || undefined)} ?disabled=${this.locked} ?autofocus=${this.definition.autofocus} @click=${this.toggle} @keydown=${this.keyDown} @focus=${this.focused} @blur=${this.blurred}>${resolveIcon(selected?.icon)}<span class="text">${text}</span>${ICON_EXPAND}</button>
    ${this.open ? html`<div class="popup" id=${popupId} popover="manual" style=${popupStyle()}>${createField({ library: this.library, context: this.context, settings: this.settings, definition: { type: "list", ariaLabel: typeof this.definition.label == "string" ? this.definition.label : this.accessibleName, options: this.options, hideCheckmark: this.definition.hideCheckmark, searchThreshold: this.definition.searchThreshold ?? this.searchThreshold } as ListFieldDefinition, value: this.value, parentPath: this.path(), changeHandler: this.selected })}</div>` : undefined}`
  }

  protected get requiredMessage() {
    return translate("formsey.requiredSelection")
  }

  protected focusControl(): boolean {
    this.trigger?.focus()
    return !!this.trigger && !this.locked
  }

  private async toggle(e: Event) {
    e.stopPropagation()
    if (this.open) {
      this.close(true)
      return
    }
    this.open = true
    await this.updateComplete
    this.nestedFields()[0]?.focusField()
  }

  private close(restoreFocus: boolean) {
    this.open = false
    if (restoreFocus) {
      this.trigger?.focus()
    }
  }

  private keyDown(e: KeyboardEvent) {
    if (!this.open && (e.key == "ArrowDown" || e.key == "ArrowUp")) {
      e.preventDefault()
      this.toggle(e)
    }
  }

  private selected(e: FieldChangeEvent<string>) {
    e.stopPropagation()
    this.close(true)
    this.commit(e.detail.value)
  }
}

getLibrary("native").registerField("select", "formsey-select", "@formsey/fields-native/SelectField")
