import { createField, customField, DataPage, DataQuery, FieldChangeEvent, getDataSource, getLibrary, LabeledField, ListFieldDefinition, Option, resolveIcon, translate } from '@formsey/core';
import { html, PropertyValues } from "lit";
import { state } from "lit/decorators.js";
import { ifDefined } from 'lit/directives/if-defined.js';
import { optionLabel, optionValue, popupStyle, Typeahead } from './helpers';
import './ListField';
import type { ListField } from './ListField';
import { OptionSource } from './OptionSource';
import { PopupController } from './Popup';

export const ICON_EXPAND = html`<svg class="chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 5.5l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.5"></path></svg>`

/**
 * `<formsey-select>`, field type `select`: A dropdown: a button showing the
 * selected option that opens the list of options. While it is closed the first
 * letters of an option select it. With a `source` the options are loaded from the
 * server when the list is opened for the first time.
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

  private readonly typeahead = new Typeahead()

  /** Knows the labels of the selected options. */
  private readonly source = new OptionSource(this)
  /** The first options of the source, so that they are only loaded once. */
  private firstPage: DataPage<Option> | undefined

  /** Asks the source for the options again, e.g. after one has been added. Keeps the value. */
  public reload() {
    this.firstPage = undefined
    this.source.reset()
    this.list?.reload()
  }

  protected willUpdate(changedProperties: PropertyValues) {
    super.willUpdate(changedProperties)
    if (!this.definition) {
      return
    }
    if (this.source.update(this.definition)) {
      this.firstPage = undefined
      if (!changedProperties.has("value") && !this.isEmpty()) {
        // The user must not go on with an option that does not exist anymore
        this.updateComplete.then(() => this.commit(undefined))
        return
      }
    }
    if (!this.isEmpty()) {
      this.source.requestNames([this.value!])
    }
  }

  /** The source of the list in the popup. */
  private readonly loadOptions = async (query: DataQuery): Promise<DataPage<Option>> => {
    const { source } = this.definition!
    const first = !query.search && query.start == 0
    if (first && this.firstPage) {
      return this.firstPage
    }
    const load = typeof source == "string" ? getDataSource(source) : source
    if (!load) {
      throw new Error(`No data source has been registered for "${source}"`)
    }
    const page = await load(query)
    if (first && !query.signal.aborted) {
      this.firstPage = page
      setTimeout(() => this.focusList())
    }
    return page
  }

  private get list(): ListField | undefined {
    return this.open ? this.nestedFields()[0] as ListField | undefined : undefined
  }

  /** The list could not get the focus as long as there were no options. */
  private async focusList() {
    await this.updateComplete
    const { activeElement } = this.getRootNode() as Document | ShadowRoot
    if (!activeElement || activeElement === this.trigger || activeElement === document.body) {
      this.list?.focusField()
    }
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
    const selected = this.options.find(option => optionValue(option) === this.value) ?? this.source.find(this.value)
    const loading = !selected && !this.isEmpty() && this.source.loadingNames
    // A value without an option is shown as it is, so that it does not get lost unnoticed
    const text = loading ? translate("formsey.records.loading") : selected ? optionLabel(selected) : this.value ?? ""
    const popupId = this.elementId + "-popup"
    return html`<button type="button" class="left trigger" id=${this.controlId} role="combobox" aria-haspopup="listbox" aria-expanded=${this.open ? "true" : "false"} aria-controls=${ifDefined(this.open ? popupId : undefined)} aria-label=${ifDefined(this.accessibleName)} aria-describedby=${ifDefined(this.describedBy)} aria-invalid=${ifDefined(this.ariaInvalidState)} aria-required=${ifDefined(this.required || undefined)} ?disabled=${this.locked} ?autofocus=${this.definition.autofocus} @click=${this.toggle} @keydown=${this.keyDown} @focus=${this.focused} @blur=${this.blurred}>${loading ? html`<span class="spinner"></span>` : resolveIcon(selected?.icon)}<span class="text">${text}</span>${ICON_EXPAND}</button>
    ${this.open ? html`<div class="popup" id=${popupId} popover="manual" style=${popupStyle()}>${createField({ library: this.library, context: this.context, settings: this.settings, definition: { type: "list", ariaLabel: typeof this.definition.label == "string" ? this.definition.label : this.definition.ariaLabel || this.accessibleName, options: this.options, ...this.definition.source ? { source: this.loadOptions, parameters: this.definition.parameters } : {}, hideCheckmark: this.definition.hideCheckmark, searchThreshold: this.definition.searchThreshold ?? this.searchThreshold } as ListFieldDefinition, value: this.value, parentPath: this.path(), changeHandler: this.selected })}</div>` : undefined}`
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
    if (this.open) return
    if (e.key == "ArrowDown" || e.key == "ArrowUp") {
      e.preventDefault()
      this.toggle(e)
      return
    }
    const { options } = this
    const index = options.length ? this.typeahead.find(e, options, options.findIndex(option => optionValue(option) === this.value)) : undefined
    if (index !== undefined) {
      e.preventDefault()
      e.stopPropagation()
      const value = options[index] && optionValue(options[index])
      if (value !== undefined && value !== this.value) {
        this.commit(value)
      }
    }
  }

  private selected(e: FieldChangeEvent<string>) {
    e.stopPropagation()
    const option = this.list?.findOption(e.detail.value)
    if (option) {
      this.source.add(option)
    }
    this.close(true)
    this.commit(e.detail.value)
  }
}

getLibrary("native").registerField("select", "formsey-select", "@formsey/fields-native/SelectField")
