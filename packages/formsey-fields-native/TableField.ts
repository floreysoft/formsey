import { ButtonFieldDefinition, CheckboxFieldDefinition, Column, createField, customField, DialogSectionFieldDefinition, FieldChangeEvent, FieldClickEvent, FieldDefinition, FieldInputEvent, FlexLayout, FormDefinition, FormField, getFormatter, getIcon, getLibrary, getPath, InvalidErrors, joinPath, Records, setPath, StringFieldDefinition, TableFieldDefinition, TableLayout, translate } from '@formsey/core';
import { html, TemplateResult } from "lit";
import { classMap } from 'lit/directives/class-map.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { repeat } from 'lit/directives/repeat.js';
import './ButtonField';
import './CheckboxField';
import './DialogSectionField';
import { boxStyles } from './helpers';

type RecordData = { [key: string]: any }
type RowKey = string | number
/** A record together with its position in the data, which is part of the path of its fields. */
type Row = { record: RecordData, index: number, key: RowKey }

/** Orders numbers by size, everything else alphabetically. Empty values come last. */
function compare(a: any, b: any): number {
  const emptyA = a === undefined || a === null || a === "", emptyB = b === undefined || b === null || b === ""
  if (emptyA || emptyB) {
    return emptyA && emptyB ? 0 : emptyA ? 1 : -1
  }
  return typeof a == "string" && typeof b == "string" ? a.localeCompare(b) : a > b ? 1 : a < b ? -1 : 0
}

/**
 * `<formsey-table>`, field type `table`: Displays records in a grid with fixed
 * columns, sorting, searching, row selection and paging.
 *
 * With `dataSource` the application is in charge: it gets click events for
 * `sort` and the page buttons and change events for the search and provides the
 * matching records as `data`.
 */
@customField("formsey-table")
export class TableField extends FormField<TableFieldDefinition, Records> {
  private get records(): RecordData[] {
    return this.value?.data || []
  }

  /** The columns to display together with their field. */
  private get columns(): { column: Column, field: FieldDefinition }[] {
    const columns = (<TableLayout | undefined>this.layoutController.layout)?.columns || []
    return columns.filter(column => column.visible).flatMap(column => {
      const field = this.definition?.fields?.find(field => field.name == column.field)
      return field?.name ? [{ column, field }] : []
    })
  }

  /** All rows that match the search. */
  private get rows(): Row[] {
    const rows = this.records.map((record, index) => ({ record, index, key: this.definition?.key ? getPath(record, this.definition.key) : index }))
    if (this.definition?.dataSource) {
      return rows
    }
    const queries = Object.entries(this.value?.search || {}).filter(([, query]) => query)
    return rows.filter(row => queries.every(([name, query]) => String(getPath(row.record, name) ?? "").toLowerCase().includes(String(query).toLowerCase())))
  }

  renderField() {
    if (!this.definition) {
      return html``
    }
    this.errors = this.errors || new InvalidErrors()
    this.layoutController.updateLayout(this.definition.layout)
    const layout = this.layoutController.layout as TableLayout | undefined
    const { inner, outer, background, elevation } = boxStyles(this.layoutController)
    const columns = this.columns
    const fixedColumns = layout?.fixedColumns || 0
    const searchable = columns.some(({ column }) => column.searchable)
    const rows = this.rows
    const { pageLength, dataSource, selectable } = this.definition
    const paged = !dataSource && !!pageLength
    // The last page may have become shorter
    const pageStart = paged ? Math.min(this.value?.pageStart || 0, this.lastPage(rows.length)) : 0
    const visibleRows = paged ? rows.slice(pageStart, pageStart + pageLength) : rows
    const grid = (part: typeof columns, fixed: boolean, first: boolean) => {
      const style = layout ? getFormatter(layout.formatter)?.containerStyle?.(layout, this.definition, fixed, first && selectable, searchable) : undefined
      return html`<div class=${classMap({ fixed })} role="table" aria-labelledby=${ifDefined(this.labelledBy)} aria-label=${ifDefined(this.accessibleName)} style=${ifDefined(style)}>
        <div class="tr" role="row">${first && selectable ? this.renderSelectAll(rows) : undefined}${part.map(({ column, field }) => this.renderHeaderCell(column, field))}</div>
        ${searchable ? html`<div class="tr" role="row">${first && selectable ? html`<div class="td ts" role="cell"></div>` : undefined}${part.map(({ column, field }) => this.renderSearchCell(column, field))}</div>` : undefined}
        ${repeat(visibleRows, row => row.index, (row, i) => this.renderRow(row, part, first, i == visibleRows.length - 1))}
      </div>`
    }
    return html`<section>
      <div class="ffg" style="${inner};${outer};${background}"><div class="fbg" style=${elevation}></div>
        <div class="tw">
          <div class="vscroll">
            <div class="tb" style=${ifDefined(layout?.fill == "grow" ? "align-self:stretch" : undefined)}>
              ${fixedColumns > 0 ? grid(columns.slice(0, fixedColumns), true, true) : undefined}
              <div class="scroll">${grid(columns.slice(fixedColumns), false, fixedColumns == 0)}</div>
            </div>
          </div>
          <div class="tnav">${this.renderActions(rows.length, pageStart)}</div>
        </div>
      </div>
    </section>`
  }

  private renderHeaderCell(column: Column, field: FieldDefinition): TemplateResult {
    const sort = this.value?.sortedBy === field.name
    const descending = this.value?.sortDirection == "descending"
    const title = typeof field.helpText == "string" ? field.helpText : undefined
    return html`<div class=${classMap({ td: true, th: true, sort })} role="columnheader" aria-sort=${ifDefined(sort ? (descending ? "descending" : "ascending") : undefined)} title=${ifDefined(title)}>${column.sortable ? html`<button type="button" @click=${(e: Event) => { e.stopPropagation(); this.sort(field.name!) }}>${field.label || field.name}${sort ? getIcon(descending ? "Sort descending" : "Sort ascending") : undefined}</button>` : field.label}</div>`
  }

  private renderSearchCell(column: Column, field: FieldDefinition): TemplateResult {
    const label = typeof field.label == "string" ? field.label : field.name!
    return html`<div class="td ts" role="cell">${column.searchable ? createField({ library: this.library, context: this.context, settings: this.settings, definition: { type: "string", ariaLabel: translate("formsey.table.search", { column: label }) } as StringFieldDefinition, value: this.value?.search?.[field.name!] || "", parentPath: joinPath(this.path(), "search"), changeHandler: e => this.search(e, field.name!), inputHandler: e => this.search(e, field.name!) }) : undefined}</div>`
  }

  private renderSelectAll(rows: Row[]): TemplateResult {
    const count = rows.filter(row => this.value?.selections?.includes(row.key)).length
    const all = rows.length > 0 && count == rows.length
    return html`<div class="td th" role="columnheader">${createField({ library: this.library, context: this.context, settings: this.settings, definition: { type: "checkbox", ariaLabel: translate("formsey.table.selectAll"), indeterminate: count > 0 && !all, disabled: rows.length == 0 } as CheckboxFieldDefinition, value: all, parentPath: this.path(), changeHandler: e => this.selectRows(e, rows), inputHandler: stop })}</div>`
  }

  private renderRow(row: Row, columns: { column: Column, field: FieldDefinition }[], first: boolean, last: boolean): TemplateResult {
    const layout = this.layoutController.layout
    const formatter = layout ? getFormatter(layout.formatter) : undefined
    const selected = !!this.definition.selectable && !!this.value?.selections?.includes(row.key)
    const selectable = first && this.definition.selectable
    return html`<div class="tr" role="row" aria-selected=${ifDefined(this.definition.selectable ? (selected ? "true" : "false") : undefined)}>${selectable ? html`<div class=${classMap({ td: true, cell: true, first: true, last, selected })} role="cell" style=${ifDefined(formatter?.fieldStyle?.(layout))}>${createField({ library: this.library, context: this.context, settings: this.settings, definition: { type: "checkbox", ariaLabel: translate("formsey.table.selectRow", { number: row.index + 1 }) } as CheckboxFieldDefinition, value: selected, parentPath: this.path(), changeHandler: e => this.selectRows(e, [row]), inputHandler: stop })}</div>` : undefined}${columns.map(({ field }, i) => html`<div class=${classMap({ td: true, cell: true, first: first && !selectable && i == 0, last, selected })} role="cell" style=${ifDefined(formatter?.fieldStyle?.(layout, field))}>${createField({ library: this.library, context: this.context, settings: this.settings, definition: { ...field, label: undefined, helpText: undefined, ariaLabel: field.ariaLabel || (typeof field.label == "string" ? field.label : field.name) }, value: getPath(row.record, field.name!), parentPath: `${this.path()}.data[${row.index}]`, errors: this.errors, clickHandler: this.clicked, inputHandler: e => this.cellChanged(e, row.index, field.name!), changeHandler: e => this.cellChanged(e, row.index, field.name!), invalidHandler: this.invalid })}</div>`)}</div>`
  }

  /** The buttons below the table: actions, actions for the selected records and paging. */
  private renderActions(rowCount: number, pageStart: number): TemplateResult | undefined {
    const { actions = [], selections = [], pageLength = 0, dataSource } = this.definition
    const count = this.value?.selections?.length || 0
    const fields: FieldDefinition[] = [...actions, ...selections.map(action => this.createSelectionAction(action, count))]
    const state = this.value?.dataSource
    const first = dataSource ? state?.canFirst === false : pageStart == 0
    const previous = dataSource ? state?.canPrevious === false : pageStart == 0
    const next = dataSource ? state?.canNext === false : pageStart + pageLength >= rowCount
    const last = dataSource ? state?.canLast === false : pageStart + pageLength >= rowCount
    if ((dataSource || pageLength > 0) && !(first && previous && next && last)) {
      const button = (name: string, icon: string, text: string, disabled: boolean) => ({ type: "button", name, icon, tooltip: translate("formsey.table." + text), disabled } as ButtonFieldDefinition)
      fields.push(button("start", "Start", "start", first), button("prev", "Previous", "previous", previous), button("next", "Next", "next", next), button("end", "End", "end", last))
    }
    if (fields.length > 0) {
      const definition = { type: "form", fields, layout: { xs: { formatter: "flex", horizontal: "right" } as FlexLayout } } as FormDefinition
      return createField({ library: this.library, context: this.context, settings: this.settings, definition, parentPath: this.path(), errors: this.errors, clickHandler: this.actionClicked, changeHandler: stop, inputHandler: stop, invalidHandler: this.invalid })
    }
  }

  /** Disables the action without a selection and asks for confirmation otherwise. */
  private createSelectionAction(action: DialogSectionFieldDefinition, count: number): FieldDefinition {
    const name = action.trigger?.tooltip || (typeof action.trigger?.text == "string" ? action.trigger.text : action.name) || ""
    const [question, ...fields] = action.fields?.length ? action.fields : [{ type: "label" }]
    const message = translate("formsey.table.confirm", { action: name, count })
    return {
      ...action,
      trigger: action.trigger && { ...action.trigger, disabled: count == 0 },
      fields: [{ ...question, default: question.default ?? (question.type == "markdown" ? message : message.replaceAll("*", "")) }, ...fields]
    } as DialogSectionFieldDefinition
  }

  /** Start of the last page. */
  private lastPage(rowCount: number): number {
    const pageLength = this.definition.pageLength || 0
    return pageLength > 0 && rowCount > 0 ? Math.floor((rowCount - 1) / pageLength) * pageLength : 0
  }

  protected actionClicked(e: FieldClickEvent) {
    if (!(e instanceof CustomEvent)) {
      return
    }
    e.stopPropagation()
    const { pageLength = 0, dataSource } = this.definition
    const start = this.value?.pageStart || 0
    const last = this.lastPage(this.rows.length)
    const targets: { [action: string]: number } = { start: 0, prev: start - pageLength, next: start + pageLength, end: last }
    const pageStart = targets[e.detail.name?.split(".").pop() || ""]
    if (pageStart === undefined || dataSource || !pageLength) {
      this.dispatchEvent(new FieldClickEvent(e.detail.name, e.detail.value, e.bubbles, e.closeable))
    } else {
      this.commit({ ...this.value, data: this.records, pageStart: Math.max(0, Math.min(last, pageStart)) })
    }
  }

  protected sort(name: string) {
    const sortDirection = this.value?.sortedBy == name && this.value.sortDirection != "descending" ? "descending" : "ascending"
    const value: Records = { ...this.value, data: this.records, sortedBy: name, sortDirection }
    if (!this.definition.dataSource) {
      const order = this.records.map((record, index) => index)
      const direction = sortDirection == "descending" ? -1 : 1
      order.sort((a, b) => compare(getPath(this.records[a], name), getPath(this.records[b], name)) * direction)
      value.data = order.map(index => this.records[index])
      value.pageStart = 0
      if (!this.definition.key && value.selections) {
        // Without a key records are selected by their position
        value.selections = value.selections.map(index => order.indexOf(+index))
      }
    }
    this.commit(value)
    if (this.definition.dataSource) {
      this.dispatchEvent(new FieldClickEvent(joinPath(this.path(), "sort"), { sortedBy: name, sortDirection }))
    }
  }

  private search(e: FieldChangeEvent<string> | FieldInputEvent<string>, name: string) {
    e.stopPropagation()
    this.value = { ...this.value, data: this.records, search: { ...this.value?.search, [name]: e.detail.value }, pageStart: 0 }
    this.publish(e.type, `${this.path()}.search.${name}`)
  }

  private selectRows(e: FieldChangeEvent<boolean>, rows: Row[]) {
    e.stopPropagation()
    const keys = rows.map(row => row.key)
    const others = (this.value?.selections || []).filter(key => !keys.includes(key))
    this.commit({ ...this.value, data: this.records, selections: e.detail.value ? [...others, ...keys] : others })
  }

  private cellChanged(e: FieldChangeEvent<any> | FieldInputEvent<any>, index: number, name: string) {
    e.stopPropagation()
    const record = structuredClone(this.records[index])
    setPath(record, name, e.detail.value)
    this.value = { ...this.value, data: this.records.map((other, i) => i == index ? record : other) }
    this.publish(e.type, e.detail.name)
  }

  private publish(type: string, path: string) {
    this.dispatchEvent(type == "input" ? new FieldInputEvent(path, this.value) : new FieldChangeEvent(path, this.value));
  }
}

function stop(e: Event) {
  e.stopPropagation()
}

getLibrary("native").registerField("table", "formsey-table", "@formsey/fields-native/TableField", {
  nestedFields: (definition: TableFieldDefinition) => definition.fields,
  valueKeys: ["data", "sortDirection", "dataSource", "selections", "sortedBy", "search", "pageStart"]
})
