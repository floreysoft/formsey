import { CheckboxFieldDefinition, createField, customField, FieldChangeEvent, getLibrary, GridFieldDefinition, LabeledField, Option, translate } from '@formsey/core';
import { html } from "lit";
import { ifDefined } from 'lit/directives/if-defined.js';
import { live } from 'lit/directives/live.js';
import './CheckboxField';
import { optionLabel, optionValue } from './helpers';

type GridValue = { [row: string]: string | string[] }

/**
 * `<formsey-grid>`, field type `grid`: The same choice for several rows, with
 * radio buttons or, with `multiselect`, checkboxes. The value contains the
 * selected column, or the list of them, for each row that has been answered.
 */
@customField("formsey-grid")
export class GridField extends LabeledField<GridFieldDefinition, GridValue> {
  static group = true

  renderField() {
    if (this.definition) {
      const { rows = [], columns = [] } = this.definition
      return html`<div class="gr" role="group" aria-labelledby=${ifDefined(this.labelledBy)} aria-label=${ifDefined(this.accessibleName)} aria-describedby=${ifDefined(this.describedBy)}>
        <div class="grt" style="grid-template-columns:repeat(${columns.length + 1},minmax(min-content,1fr))">
          <span></span>${columns.map(column => html`<span class="grc" aria-hidden="true">${optionLabel(column)}</span>`)}
          ${rows.map((row, index) => this.renderRow(row, index, columns))}
        </div>
      </div>`
    }
  }

  /** The names of the columns are above the first row. */
  public get alignmentElement(): Element | undefined {
    return this.renderRoot.querySelector("div.grc") || undefined
  }

  protected renderRow(row: Option, index: number, columns: Option[]) {
    const labelId = `${this.elementId}-row${index}`
    const multiselect = this.definition?.multiselect
    return html`<div class="grr" role=${multiselect ? "group" : "radiogroup"} aria-labelledby=${labelId} aria-required=${ifDefined(!multiselect && this.required || undefined)}>
      <span id=${labelId}>${optionLabel(row)}</span>
      ${columns.map(column => html`<div class="grc">${multiselect ? this.renderCheckbox(row, column) : this.renderRadio(row, column, index)}</div>`)}
    </div>`
  }

  protected renderRadio(row: Option, column: Option, index: number) {
    return html`<label><input class="hid" type="radio" name=${`${this.path() || this.elementId}-${index}`} value=${optionValue(column)} aria-label=${optionLabel(column)} .checked=${live(this.selected(row).includes(optionValue(column)))} ?disabled=${this.locked} @change=${(e: Event) => this.select(e, row, column, true)} @input=${stop} @focus=${this.focused} @blur=${this.blurred}><span class="rb"><span class="r"></span></span></label>`
  }

  protected renderCheckbox(row: Option, column: Option) {
    return createField({ library: this.library, context: this.context, settings: this.settings, definition: { type: "checkbox", ariaLabel: optionLabel(column), disabled: this.locked } as CheckboxFieldDefinition, value: this.selected(row).includes(optionValue(column)), parentPath: this.path(), changeHandler: (e: FieldChangeEvent<boolean>) => this.select(e, row, column, !!e.detail.value), inputHandler: stop })
  }

  /** The selected columns of a row. */
  private selected(row: Option): string[] {
    const value = this.value?.[optionValue(row)]
    return Array.isArray(value) ? value : value === undefined || value === null ? [] : [value]
  }

  /** Every row has to be answered. */
  protected isEmpty(): boolean {
    return (this.definition?.rows || []).some(row => this.selected(row).length == 0)
  }

  protected get requiredMessage() {
    return translate("formsey.requiredRows")
  }

  /** Publishes the answers in the order of the rows and columns. */
  private select(e: Event, changedRow: Option, changedColumn: Option, checked: boolean) {
    e.stopPropagation()
    const { rows = [], columns = [], multiselect } = this.definition!
    const value: GridValue = {}
    for (const row of rows) {
      let selected = this.selected(row)
      if (row === changedRow) {
        const changed = optionValue(changedColumn)
        selected = columns.map(optionValue).filter(column => column === changed ? checked : multiselect && selected.includes(column))
      }
      if (selected.length) {
        value[optionValue(row)] = multiselect ? selected : selected[0]
      }
    }
    this.commit(Object.keys(value).length ? value : undefined)
  }
}

function stop(e: Event) {
  e.stopPropagation()
}

getLibrary("native").registerField("grid", "formsey-grid", "@formsey/fields-native/GridField")
