import { CheckboxFieldDefinition, createField, customField, FieldChangeEvent, FieldInputEvent, getLibrary, LabeledField, ListFieldDefinition, Option, StringFieldDefinition, translate } from '@formsey/core';
import { html, PropertyValues } from "lit";
import { state } from "lit/decorators.js";
import { ifDefined } from 'lit/directives/if-defined.js';
import './CheckboxField';
import { optionLabel, optionValue, renderOptions, Typeahead } from './helpers';
import './OptionField';
import type { OptionField } from './OptionField';
import { OptionSource } from './OptionSource';
import './SearchField';

/**
 * `<formsey-list>`, field type `list`: A list of options with keyboard
 * navigation, also by the first letters of an option, optional search box and multi selection. The value is the
 * selected value or, with `multiselect`, an array. `selectAll` selects all options
 * that match the search. With a `source` the options are loaded from the server.
 */
@customField("formsey-list")
export class ListField extends LabeledField<ListFieldDefinition, string | string[]> {
  static group = true
  static multiline = true

  /** The text entered into the search box. */
  @state()
  private query: string | undefined

  /** The option that can be reached with the tab key. */
  @state()
  private current: string | undefined

  private get selected(): string[] {
    return Array.isArray(this.value) ? this.value : this.value === undefined || this.value === null ? [] : [this.value]
  }

  private readonly source = new OptionSource(this)
  private readonly typeahead = new Typeahead()

  /** The options that match the search. */
  private get matchingOptions(): Option[] {
    return this.source.matching(this.query ?? this.definition?.query, this.definition?.max)
  }

  /** The option with a value, undefined if it has not been loaded yet. */
  public findOption(value: string): Option | undefined {
    return this.source.find(value)
  }

  /** Asks the source for the options again. Keeps the value. */
  public reload() {
    this.source.reset()
  }

  protected willUpdate(changedProperties: PropertyValues) {
    super.willUpdate(changedProperties)
    if (this.definition) {
      if (this.source.update(this.definition) && !changedProperties.has("value") && !this.isEmpty()) {
        // The user must not go on with an option that does not exist anymore
        this.updateComplete.then(() => this.commit(undefined))
      }
      this.source.request(this.query ?? this.definition.query)
    }
  }

  protected updated() {
    const options = this.optionFields
    const { max } = this.definition || {}
    this.source.observe(max && options.length >= max ? undefined : options[options.length - 1])
  }

  private get optionFields(): OptionField[] {
    return [...this.renderRoot.querySelectorAll<OptionField>(".options formsey-option")]
  }

  renderField() {
    if (this.definition) {
      const { searchThreshold, multiselect, selectAll, hideCheckmark, label } = this.definition
      const search = this.source.searchable(searchThreshold) ? html`<div class="search" @keydown=${this.searchKeyDown}>${createField({ library: this.library, context: this.context, settings: this.settings, definition: { type: "search", placeholder: translate("formsey.search"), ariaLabel: translate("formsey.search"), autocomplete: "off", disabled: this.locked } as StringFieldDefinition, value: this.query, parentPath: this.path(), inputHandler: this.search, changeHandler: this.search })}</div>` : undefined
      const matches = this.matchingOptions
      const selected = this.selected
      const values = matches.map(optionValue)
      const current = [this.current, ...selected].find(value => value !== undefined && values.includes(value)) ?? values[0]
      const count = values.filter(value => selected.includes(value)).length
      const all = multiselect && selectAll && values.length > 1 ? html`<div class="all">${createField({ library: this.library, context: this.context, settings: this.settings, definition: { type: "checkbox", controlLabel: translate("formsey.selectAll"), indeterminate: count > 0 && count < values.length, disabled: this.locked } as CheckboxFieldDefinition, value: count == values.length, parentPath: this.path(), inputHandler: (e: Event) => e.stopPropagation(), changeHandler: (e: FieldChangeEvent<boolean>) => this.toggleAll(e, values) })}</div>` : undefined
      return html`${search}${all}<div class="options" role="listbox" id=${this.controlId} aria-labelledby=${ifDefined(label ? this.labelId : undefined)} aria-label=${ifDefined(this.accessibleName)} aria-describedby=${ifDefined(this.describedBy)} aria-invalid=${ifDefined(this.ariaInvalidState)} aria-required=${ifDefined(this.required || undefined)} aria-disabled=${ifDefined(this.locked || undefined)} aria-multiselectable=${ifDefined(multiselect || undefined)} aria-busy=${ifDefined(this.source.loading || undefined)} @keydown=${this.keyDown}>${renderOptions(matches, this.controlId, (option, i) => html`<formsey-option passive ?hideCheckmark=${hideCheckmark} .disabled=${this.locked} .tabbable=${values[i] === current} .query=${this.query ?? this.definition?.query ?? ""} .definition=${{ icon: option.icon, label: optionLabel(option) } as any} .value=${selected.includes(values[i])} .parentPath=${this.path()} @focusin=${() => this.current = values[i]} @change=${(e: Event) => this.select(e, values[i])}></formsey-option>`)}</div>${this.source.render() ?? (matches.length == 0 ? html`<div class="empty" role="status">${translate(this.definition.source && !this.query ? "formsey.records.empty" : "formsey.noResults")}</div>` : undefined)}`;
    }
  }

  protected get requiredMessage() {
    return translate("formsey.requiredSelection")
  }

  protected focusControl(): boolean {
    const search = this.nestedFields().find(field => field.parentElement?.classList.contains("search"))
    if (search) {
      return search.focusField()
    }
    const options = this.optionFields
    return !!(options.find(option => option.tabbable) || options[0])?.focusField()
  }

  private toggleAll(e: FieldChangeEvent<boolean>, values: string[]) {
    e.stopPropagation()
    const others = this.selected.filter(value => !values.includes(value))
    this.commit(e.detail.value ? [...others, ...values] : others)
  }

  private select(e: Event, value: string) {
    e.stopPropagation()
    this.current = value
    if (this.definition?.multiselect) {
      this.commit(this.selected.includes(value) ? this.selected.filter(item => item !== value) : [...this.selected, value])
    } else {
      this.commit(value)
    }
  }

  private search(e: FieldInputEvent<string>) {
    e.stopPropagation()
    this.query = e.detail.value
  }

  private keyDown(e: KeyboardEvent) {
    const options = this.optionFields
    const index = options.findIndex(option => option.contains(e.target as Node))
    let next
    switch (e.key) {
      case "ArrowUp":
        next = options[index - 1] || this.nestedFields().find(field => field.parentElement?.classList.contains("search"))
        break;
      case "ArrowDown":
        next = options[index + 1]
        break;
      case "Home":
        next = options[0]
        break;
      case "End":
        next = options[options.length - 1]
        break;
      default: {
        const found = this.typeahead.find(e, this.matchingOptions, index)
        if (found === undefined) return
        next = options[found]
      }
    }
    e.preventDefault()
    e.stopPropagation()
    next?.focusField()
  }

  private searchKeyDown(e: KeyboardEvent) {
    if (e.key == "ArrowDown") {
      e.preventDefault()
      e.stopPropagation()
      this.optionFields[0]?.focusField()
    } else if (e.key == "Enter") {
      // Never submits the form
      e.preventDefault()
      e.stopPropagation()
      const match = this.query && !this.source.searching ? this.matchingOptions[0] : undefined
      if (match && !this.definition?.multiselect) {
        this.select(e, optionValue(match))
      }
    }
  }
}

getLibrary("native").registerField("list", "formsey-list", "@formsey/fields-native/ListField")
