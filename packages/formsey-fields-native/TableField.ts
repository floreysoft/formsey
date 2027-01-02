import { ButtonFieldDefinition, cleanHtml, Column, columnWidth, createField, customField, DataSource, DialogSectionFieldDefinition, FieldChangeEvent, FieldClickEvent, FieldDefinition, FieldInputEvent, findComponent, FlexLayout, FormDefinition, fromRecords, getIcon, getLibrary, getPath, InvalidErrors, isVisible, joinPath, LabeledField, LabelFieldDefinition, LayoutController, Option, Records, rowHeight, SelectionRule, setPath, StringFieldDefinition, TableFieldDefinition, TableRecord, toRecords, translate, withScope } from '@formsey/core';
import { html, nothing, PropertyValues, TemplateResult } from "lit";
import { state } from "lit/decorators.js";
import { classMap } from 'lit/directives/class-map.js';
import { guard } from 'lit/directives/guard.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { repeat } from 'lit/directives/repeat.js';
import './ButtonField';
import './DateFormatField';
import './DialogSectionField';
import { EndFollower } from './EndFollower';
import { boxStyles, colorStyle, cssSize, optionLabel, optionValue } from './helpers';
import { PageLoader } from './PageLoader';
import { FieldColumn, groupHeading, matches, nextDirection, rowButtons, selectionFits, SortDirection, sortOrder, tableLayout, themeOf, visibleColumns, recordIcon } from './records';
import './SearchField';
import { Sorter } from './Sorter';

/** Waits for the user to finish typing before the source is asked. */
const SEARCH_DELAY = 300


/** Displayed without any `fields`. */
const DEFAULT_FIELDS: FieldDefinition[] = [{ type: "label", name: "label" }]

type RowKey = string | number
/** Puts the cells of a row together: before the columns, the columns, after the columns. */
type Line = (first: TemplateResult | undefined, cells: TemplateResult[], last: TemplateResult | undefined) => TemplateResult
/** A record of the source or the definition. */
type Given = { key: RowKey, record: TableRecord }
/**
 * `index` is the position within `data` of the value, undefined for given records. `path` is the one of the record
 * within the value. `number` counts all records from 1, for screen readers.
 */
type Row = Given & { id: string, path: string, number: number, index?: number }

/**
 * `<formsey-table>`, field type `table`: Records in rows and columns with
 * sorting, searching, group headings, selection and paging.
 *
 * With `mode: "readonly"` the user can only look at the records and select them.
 * Otherwise the cells are inputs, the rows can be moved and, with `addRows`,
 * added and removed.
 *
 * The records are part of the value (`data`), of the definition (`items`) or come
 * from a `source` that is asked for one page after the other. The field does not
 * know where they come from: the application provides a function with
 * `registerDataSource`, the definition refers to it by name.
 *
 * Fires click events with the path of the field and
 *
 * - the name of an action. For `rowActions` the value is the record
 * - `accept` if a record that can only be selected is double-clicked or confirmed with Enter. With
 *   `selectOnFocus: false` each time the user chooses a record
 */
@customField("formsey-table")
export class TableField extends LabeledField<TableFieldDefinition, Records> {
  static container = true
  static group = true

  /** The records of the source loaded so far, or those of the definition. */
  @state()
  private given: Given[] = []

  /** The columns with an open search field. The name of the one for all columns is empty. */
  @state()
  private searching: string[] = []

  /** The text entered into the search field for all columns. */
  @state()
  private query: string | undefined

  /** The texts entered into the search fields of the columns. */
  @state()
  private filters: { [name: string]: string } = {}

  @state()
  private sorting: { name: string, direction: SortDirection } | undefined

  /** First row of the current page. */
  @state()
  private pageStart = 0

  /** Number of additional pages that have been shown while scrolling. */
  @state()
  private pagesShown = 1

  /** The row that can be reached with the tab key. */
  @state()
  private current: string | undefined

  /** The row that is being edited stays visible even if it does not match the search anymore. */
  private editedRow: string | undefined

  /** Identifies the rows of the value, so that they keep their state when others are removed or moved. */
  private ids: number[] = []
  private nextId = 0

  /** All given records that have been loaded, so that a selection survives another search. */
  private known = new Map<RowKey, TableRecord>()
  /** Identifies what the rows have been loaded for. */
  private request: { source: string | DataSource | undefined, parameters: string, search: string } | undefined
  private loader = new PageLoader(this)
  private sorter = new Sorter(this, () => this.renderRoot.querySelector<HTMLElement>(":scope>.lfw>section>.results>.rows"), () => this.rowElements.filter(row => row.classList.contains("fs-sortable")), (from, to) => this.moveRow(from, to))
  private searchTimers = new Map<string, ReturnType<typeof setTimeout>>()
  private endObserver: IntersectionObserver | undefined
  private sizeObserver: ResizeObserver | undefined
  private layoutController = new LayoutController(this)
  /** As long as there are more rows to load, the last one is not the end. */
  private endFollower = new EndFollower(this, () => this.renderRoot.querySelector<HTMLElement>(":scope>.lfw>section>.results"), () => !!this.definition?.followEnd && !this.pagedByButtons && !this.loader.more && !this.canShowMore)

  constructor() {
    super()
    this.addController(this.layoutController)
    this.addController(this.endFollower)
  }

  /** The records shown so far, with the changes of the user. */
  public get items(): TableRecord[] {
    return this.rows.map(row => row.record)
  }

  /** The selected records, as far as they have been loaded. */
  public get selectedItems(): TableRecord[] {
    const rows = new Map(this.rows.map(row => [row.key, row.record]))
    return this.selected.map(key => rows.get(key) ?? this.known.get(key)).filter(item => item !== undefined)
  }

  private get editing(): boolean {
    return this.definition?.mode != "readonly" && !this.disabled
  }

  private get multiple(): boolean {
    return !!this.definition?.selectable && (this.editing || !!this.definition.multiselect)
  }

  private get selected(): RowKey[] {
    return this.value?.selections || []
  }

  private get fields(): FieldDefinition[] {
    return this.definition?.fields || DEFAULT_FIELDS
  }

  private get columns(): FieldColumn[] {
    return visibleColumns(tableLayout(this.layoutController.layout, this.fields), this.fields)
  }

  /**
   * For each column the name its search text is stored with, undefined if it has no magnifier. Without `searchable`
   * columns one text is for all of them: its name is empty, and the first column with a label has the magnifier.
   */
  private searchNames(columns: FieldColumn[]): (string | undefined)[] {
    if (columns.some(({ column }) => column.searchable)) {
      return columns.map(({ column, field }) => column.searchable ? field.name : undefined)
    }
    const first = this.definition?.search ? Math.max(columns.findIndex(hasHeading), 0) : -1
    return columns.map((column, i) => i == first ? "" : undefined)
  }

  private get rowElements(): HTMLElement[] {
    return [...this.renderRoot.querySelectorAll<HTMLElement>(":scope>.lfw>section>.results>.rows>.row")]
  }

  /** The records of the definition that have not been removed. The number of records of a source is not known. */
  private get givenCount(): number {
    const { source, items = [] } = this.definition!
    const removed = new Set(this.value?.removed)
    return source ? 0 : items.filter((record, index) => !removed.has(this.givenKey(record, index))).length
  }

  /** The records of the value including empty ones to reach the minimum. */
  private get data(): TableRecord[] {
    const data: TableRecord[] = toRecords(this.value?.data || [], this.definition || {})
    const { addRows, min = 0, source } = this.definition!
    const missing = this.editing && addRows && !source ? min - data.length - this.givenCount : 0
    return missing > 0 ? [...data, ...Array.from({ length: missing }, () => ({}))] : data
  }

  /** All rows that match the search. */
  private get rows(): Row[] {
    const data = this.data
    this.ids.length = Math.min(this.ids.length, data.length)
    while (this.ids.length < data.length) {
      this.ids.push(this.nextId++)
    }
    const { source, query } = this.definition!
    const { changes = {} } = this.value || {}
    const removed = new Set(this.value?.removed)
    const given: Row[] = this.given.map(({ key, record }, i) => ({ key, record: changes[key] ?? record, id: "given-" + key, path: `changes.${key}`, number: i + 1 })).filter(({ key }) => !removed.has(key))
    const before = source ? 0 : this.given.length
    let own: Row[] = data.map((record, index) => ({ key: this.dataKey(record, index), record, id: "own-" + this.ids[index], path: `data[${index}]`, number: before + index + 1, index }))
    if (!this.editing && this.sorting) {
      own = sortOrder(own.map(row => row.record), this.sorting.name, this.sorting.direction, this.definition!.group).map(index => own[index])
    }
    if (source) {
      // New records are shown first, the end may never be reached
      return [...own, ...given]
    }
    const paths = this.columns.flatMap(({ column }) => [column.field, column.badge, column.description])
    return [...given, ...own].filter(row => row.id === this.editedRow || matches(row.record, paths, this.query ?? query) && Object.entries(this.filters).every(([name, text]) => matches(row.record, [name], text)))
  }

  /** The rows of a page, undefined if all of them are shown. */
  private get pageLength(): number | undefined {
    const { pageLength, paging, source } = this.definition!
    return pageLength || (paging == "buttons" ? 10 : source ? 50 : undefined)
  }

  private get pagedByButtons(): boolean {
    const { paging, source } = this.definition!
    return !!this.pageLength && (paging || (source ? "scroll" : "buttons")) == "buttons"
  }

  private dataKey(record: TableRecord, index: number): RowKey {
    return getPath(record, this.definition?.key || "id") ?? index
  }

  private givenKey(record: TableRecord, index: number): RowKey {
    return getPath(record, this.definition?.key || "id") ?? String(index)
  }

  connectedCallback() {
    super.connectedCallback()
    this.endObserver = new IntersectionObserver(entries => {
      if (entries[entries.length - 1].isIntersecting) {
        this.showMore()
      }
      // The second margin is for tables that scroll in a box of their own
    }, { rootMargin: "200px", scrollMargin: "200px" } as IntersectionObserverInit)
    this.sizeObserver = new ResizeObserver(() => this.placeSearch())
    this.sizeObserver.observe(this)
    if (this.hasUpdated) {
      this.observe()
      if (this.loader.loading) {
        // Has been interrupted when the field was removed
        this.load()
      }
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    this.searchTimers.forEach(timer => clearTimeout(timer))
    this.loader.stop()
    this.endObserver?.disconnect()
    this.sizeObserver?.disconnect()
  }

  protected willUpdate(changedProperties: PropertyValues) {
    super.willUpdate(changedProperties)
    if (!this.definition) {
      return
    }
    const { source, items, parameters, query } = this.definition
    const before = changedProperties.get("definition") as TableFieldDefinition | undefined
    if (before && before.name !== this.definition.name) {
      // The element is used for another table now
      this.searching = []
      this.query = undefined
      this.filters = {}
      this.sorting = undefined
      this.pageStart = 0
    }
    if (before && before.query !== query) {
      this.query = undefined
    }
    // Nobody could remove the text of a column that is not shown anymore
    this.layoutController.updateLayout(this.definition.layout)
    const names = this.searchNames(this.columns)
    this.searching.filter(name => !names.includes(name)).forEach(name => this.endSearch(name))
    if (["query", "filters"].some(name => changedProperties.has(name)) || changedProperties.has("sorting") && this.sorting || before && before.query !== query) {
      this.editedRow = undefined
      this.pageStart = 0
      this.pagesShown = 1
    }
    if (!source) {
      if (!this.request || before && before.items !== items || this.request.source || changedProperties.has("sorting")) {
        this.request = { source, parameters: "", search: "" }
        this.loader.reset()
        this.showItems(items || [])
      }
      return
    }
    const filters = Object.fromEntries(Object.entries(this.filters).filter(([, text]) => text))
    const request = { source, parameters: JSON.stringify(parameters ?? {}), search: JSON.stringify([this.query ?? query ?? "", filters, this.sorting]) }
    const previous = this.request
    if (!previous || previous.source !== request.source || previous.parameters !== request.parameters || previous.search !== request.search) {
      this.request = request
      const otherRecords = previous && (previous.source !== request.source || previous.parameters !== request.parameters)
      if (otherRecords && !changedProperties.has("value") && this.selected.length > 0) {
        // The user must not go on with a record that is not visible anymore
        this.updateComplete.then(() => this.commit({ ...this.value, selections: [] }))
      }
      this.pageStart = 0
      this.loader.replacing = true
      this.load()
    }
  }

  renderField(): TemplateResult | undefined {
    if (!this.definition) {
      return
    }
    this.errors = this.errors || new InvalidErrors()
    const { source, height, emptyText, rowActions, group, addRows, min = 0, selectable = false, sortable = true, query } = this.definition
    const { loading, failed, more, replacing } = this.loader
    const { editing, multiple } = this
    const layout = tableLayout(this.layoutController.layout, this.fields)
    const { inner, outer, background, elevation } = boxStyles(this.layoutController)
    const columns = visibleColumns(layout, this.fields)
    const rows = this.rows
    const length = this.pageLength
    const start = this.pagedByButtons ? this.visiblePage(rows.length) : 0
    const visible = this.pagedByButtons ? rows.slice(start, start + length!) : source || !length ? rows : rows.slice(0, length * this.pagesShown)

    const selected = new Set(this.selected)
    const ids = visible.map(row => row.id)
    const current = [this.current, visible.find(row => selected.has(row.key))?.id].find(id => id !== undefined && ids.includes(id)) ?? ids[0]
    const removable = editing && !!addRows && (!!source || this.data.length + this.givenCount > min)
    // While searching the neighbours of a row are not visible
    const filtered = !!(this.query ?? query) || Object.values(this.filters).some(text => text)
    const movable = editing && sortable && !group && this.data.length > 1
    const firstMovable = visible.findIndex(row => row.index !== undefined)
    const buttons = removable || !!rowActions?.length
    const searches = this.searchNames(columns)
    const head = multiple || columns.some(hasHeading) || searches.some(name => name !== undefined)
    const automatic = layout.fill == "shrink" ? "auto" : editing ? "minmax(min-content, 1fr)" : "minmax(0, 1fr)"
    const tracks = [...movable ? ["max-content"] : [], ...multiple ? ["max-content"] : [], ...columns.map(({ column }) => columnWidth(column, automatic)), ...buttons ? ["max-content"] : []]
    const rowStyle = `${layout.rowHeight ? `;--fs-row-height:${rowHeight(layout)}` : ""}${layout.vertical == "top" ? ";--fs-row-align:start" : layout.vertical == "bottom" ? ";--fs-row-align:end" : ""}`
    const cell = editing ? "cell" : "gridcell"

    // Columns that stay visible while the table is scrolled horizontally are wrapped, together with the selection
    const fixed = Math.min(layout.fixedColumns || 0, columns.length)
    const line: Line = (first, cells, last) => fixed ?
      html`<div class="fixed" style="grid-column:span ${fixed + (multiple ? 1 : 0) + (movable ? 1 : 0)}">${first}${cells.slice(0, fixed)}</div>${cells.slice(fixed)}${last}` : html`${first}${cells}${last}`
    const empty = html`<div class="cell" role=${cell}></div>`
    // Without any names the only magnifier has the whole line for its field
    const headers = columns.some(hasHeading) || !searches.includes("") ? columns.map((column, i) => this.renderHeaderCell(column, searches[i])) :
      columns.map((column, i) => i == 0 ? this.renderHeaderCell(column, "", fixed || columns.length) : i < fixed || !fixed ? html`` : empty)
    const pending = loading && (visible.length == 0 || !replacing)
    return html`<section style="${outer};${inner};${background}"><div class="fbg" style=${elevation}></div>
      <div class=${classMap({ results: true, editing, choosing: selectable, busy: loading && replacing, shrink: layout.fill == "shrink" })} style=${ifDefined(height ? `height:${cssSize(height)}` : undefined)}>
        ${head || visible.length ? html`<div class="rows" role=${editing ? "table" : "grid"} aria-labelledby=${ifDefined(this.labelledBy)} aria-label=${ifDefined(this.accessibleName)} aria-describedby=${ifDefined(this.describedBy)} aria-multiselectable=${ifDefined(multiple && !editing ? "true" : undefined)} aria-busy=${loading ? "true" : "false"} aria-rowcount=${ifDefined(more ? "-1" : undefined)} style="grid-template-columns:${tracks.join(" ")}${rowStyle}" @keydown=${this.keyDown}>
          ${head ? html`<div class="head"><div class="line" role="row">${line(html`${movable ? empty : undefined}${multiple ? this.renderSelectAll(rows, selected) : undefined}`, headers, buttons ? html`<div class="cell tools" role=${cell}></div>` : undefined)}</div></div>` : undefined}
          ${repeat(visible, row => row.id, (row, i) => {
            const name = groupHeading(row.record, visible[i - 1]?.record, group)
            const heading = name ? html`<div class="group" role="row"><div role=${cell} aria-colspan=${tracks.length}>${name}</div></div>` : undefined
            const isSelected = selected.has(row.key), isCurrent = row.id === current
            const content = () => this.renderRow(row, columns, searches, line, { theme: themeOf(row.record, layout), editing, selectable, multiple, movable, position: movable && !filtered && row.index !== undefined ? i - firstMovable : undefined, removable, buttons, selected: isSelected, current: isCurrent })
            // Only the rows that have changed are rendered, there may be thousands of them
            return html`${heading}${editing ? content() : guard([row.record, this.definition, this.layoutController.layout, isSelected, isCurrent], content)}`
          })}
        </div>` : undefined}
        <div class="state" role="status">${pending ? html`<span class="spinner"></span>${translate("formsey.records.loading")}` : !loading && !failed && visible.length == 0 ? filtered ? translate("formsey.noResults") : emptyText || translate("formsey.records.empty") : undefined}</div>
        ${failed ? html`<div class="failure" role="alert">${translate("formsey.records.failed")}<button type="button" @click=${this.retry}>${translate("formsey.records.retry")}</button></div>` : undefined}
        <div class="end"></div>
      </div>
      ${this.renderToolbar(rows.length, start)}
    </section>`
  }

  /** The name of a column, with a magnifier in front of it if there is a `search`, see `searchNames`. */
  private renderHeaderCell({ column, field }: FieldColumn, search: string | undefined, span = 1): TemplateResult {
    const direction = this.sorting?.name === field.name ? this.sorting?.direction : undefined
    const title = typeof field.helpText != "string" ? undefined : field.helpTextFormat == "html" ? cleanHtml(field.helpText).textContent || undefined : field.helpText
    const heading = !hasHeading({ column, field }) ? undefined : column.sortable ?
      html`<button type="button" class=${classMap({ "fs-sort": true, active: !!direction })} @click=${(e: Event) => this.sort(e, field.name!)}><span>${field.label || field.name}</span>${getIcon(direction == "descending" ? "Sort descending" : "Sort ascending")}</button>` :
      html`<span>${field.label}</span>`
    if (search === undefined) {
      return heading ? html`<div class="cell ${column.horizontal || ""} ${widthClass(column)}" role="columnheader" aria-sort=${ifDefined(direction)} title=${ifDefined(title)}>${heading}</div>` : html`<div class="cell" role=${this.editing ? "cell" : "gridcell"}></div>`
    }
    const name = (typeof field.label == "string" && field.label) || field.name!
    const label = search ? translate("formsey.table.search", { column: name }) : translate("formsey.search")
    const open = this.searching.includes(search)
    const toggle = (e: Event) => this.toggleSearch(e, search)
    // Screen readers repeat the name of the column for each cell: without the one of the magnifier
    return html`<div class="cell ${column.horizontal || ""} ${searchClass(column)} ${widthClass(column)}" role="columnheader" aria-label=${heading || search ? name : label} aria-sort=${ifDefined(direction)} aria-colspan=${ifDefined(span > 1 ? span : undefined)} style=${ifDefined(span > 1 ? `grid-column:span ${span}` : undefined)} title=${ifDefined(title)} @keydown=${open ? (e: KeyboardEvent) => this.searchKeyDown(e, search) : undefined}>
      <button type="button" class=${classMap({ "fs-search": true, active: open })} aria-label=${label} title=${label} aria-expanded=${open ? "true" : "false"} @click=${toggle}>${getIcon("Search")}</button>${heading}
      ${open ? html`<div class="filters">${this.renderSearch(search, label)}<button type="button" class="fs-close" aria-label=${translate("formsey.closeSearch")} title=${translate("formsey.closeSearch")} @click=${toggle}>${getIcon("Cancel")}</button></div>` : undefined}</div>`
  }

  /** The search field for a column or, without a name, for all of them. Those of other libraries are too large for the header. */
  private renderSearch(name: string, label: string): TemplateResult | undefined {
    const definition = { type: "search", placeholder: label, ariaLabel: label, autocomplete: "off" } as StringFieldDefinition
    const handler = (e: FieldInputEvent<string> | FieldChangeEvent<string>) => this.searched(e, name)
    return createField({ library: getLibrary("native"), context: this.context, settings: this.settings, definition, value: name ? this.filters[name] : this.query ?? this.definition!.query, parentPath: this.path(), changeHandler: handler, inputHandler: handler })
  }

  /** A box with a checkmark. Within rows that are selected as a whole it is only an image. */
  private renderMark(checked: boolean | "mixed"): TemplateResult {
    return html`<span class=${classMap({ mark: true, checked: !!checked })}>${checked == "mixed" ? html`<span class="mixed"></span>` : checked ? getIcon("Checkmark") : undefined}</span>`
  }

  private renderSelectAll(rows: Row[], selected: Set<RowKey>): TemplateResult {
    const count = this.selected.length
    const all = rows.length > 0 && rows.every(row => selected.has(row.key))
    const label = `${translate("formsey.table.selectAll")}${count ? ` (${translate("formsey.table.selected", { count })})` : ""}`
    return html`<div class="cell" role="columnheader"><button type="button" class="fs-check" role="checkbox" aria-checked=${all ? "true" : count ? "mixed" : "false"} aria-label=${label} title=${label} ?disabled=${rows.length == 0 || this.locked} @click=${(e: Event) => { e.stopPropagation(); this.selectRows(rows, !all) }}>${this.renderMark(all || (count ? "mixed" : false))}${count ? html`<span class="count" aria-hidden="true">${count}</span>` : undefined}</button></div>`
  }

  private renderRow(row: Row, columns: FieldColumn[], searches: (string | undefined)[], line: Line, state: { theme: string, editing: boolean, selectable: boolean, multiple: boolean, movable: boolean, position: number | undefined, removable: boolean, buttons: boolean, selected: boolean, current: boolean }): TemplateResult {
    const { theme, editing, selectable, multiple, movable, position, removable, buttons, selected, current } = state
    const role = editing ? "cell" : "gridcell"
    const { number } = row
    const mark = !multiple ? undefined : html`<div class="cell" role=${role}>${editing ?
      html`<button type="button" class="fs-check" role="checkbox" aria-checked=${selected ? "true" : "false"} aria-label=${translate("formsey.table.selectRow", { number })} @click=${(e: Event) => { e.stopPropagation(); this.selectRows([row], !selected) }}>${this.renderMark(selected)}</button>` : this.renderMark(selected)}</div>`
    const cells = columns.map((column, i) => html`<div class="cell ${column.column.horizontal || ""} ${searches[i] === undefined ? "" : searchClass(column.column)} ${column.column.width?.selection == "minmax" ? "" : "auto"}" role=${role}>${this.renderCell(column, row, editing)}</div>`)
    const last = !buttons ? undefined : html`<div class="cell actions" role=${role}>${rowButtons(this.definition!.rowActions, row.record, this.disabled).map(definition => createField({ library: this.library, context: this.context, settings: this.settings, definition, parentPath: this.path(), clickHandler: e => this.rowActionClicked(e, definition.name, row) }))}${removable ? html`<button type="button" class="fs-remove" aria-label=${translate("formsey.table.remove", { number })} title=${translate("formsey.table.remove", { number })} @click=${(e: Event) => this.removeRow(e, row)}>${getIcon("Cancel")}</button>` : undefined}</div>`
    if (editing) {
      const handle = movable ? html`<div class="cell move" role=${role}>${position === undefined ? undefined : this.sorter.handle(position, translate("formsey.table.move", { number }))}</div>` : undefined
      return html`<div class=${classMap({ row: true, selected, "fs-sortable": position !== undefined, [theme]: !!theme })} role="row" data-key=${row.key} ?dragged=${position !== undefined && this.sorter.dragged === position}>${line(html`${handle}${mark}`, cells, last)}</div>`
    }
    return html`<div class=${classMap({ row: true, selected, selectable, [theme]: !!theme })} role="row" tabindex=${current ? "0" : "-1"} data-key=${row.key} aria-selected=${ifDefined(selectable ? (selected ? "true" : "false") : undefined)} aria-disabled=${ifDefined(this.disabled ? "true" : undefined)} @focusin=${() => this.current = row.id} @click=${(e: Event) => this.rowClicked(e, row)} @dblclick=${(e: Event) => this.rowDoubleClicked(e, row)}>${line(mark, cells, last)}</div>`
  }

  /** Rules refer to the other values of the row. */
  private rowContext(row: Row): any {
    return withScope(this.context, this.fields, row.record)
  }

  private renderCell({ column, field }: FieldColumn, row: Row, editing: boolean): unknown {
    if (field.visible !== undefined && !isVisible(field.visible, this.rowContext(row).scopes)) {
      return undefined
    }
    const wrap = column.wrap || (field as LabelFieldDefinition).wrap
    const content = editing ? this.renderInput(column.wrap && field.type == "label" ? { ...field, wrap } as LabelFieldDefinition : field, row) : this.renderValue(field.name, row)
    if (editing && !column.icon && !column.badge && !column.description) {
      return content
    }
    const badge = this.renderValue(column.badge, row)
    const description = this.renderValue(column.description, row)
    const icon = column.icon ? getPath(row.record, column.icon) : undefined
    const color = column.icon && column.color ? colorStyle(getPath(row.record, column.color)) : undefined
    const below = column.badgePosition == "description"
    const text = `text ${wrap == "wrap" || wrap == "lines" ? wrap : ""}`
    if (!column.icon && !column.badge && !column.description) {
      // Most cells are like this. Without the places for the rest thousands of them are drawn faster. The record must not
      // matter: another template replaces the content, and the user could not go on typing
      return html` <div class="texts"><div class="title"><div class=${text}>${content}</div></div></div>`
    }
    const about = description ? html`<div class="description">${description}</div>` : undefined
    return html`${column.icon ? html`<div class=${color ? "icon colored" : "icon"} style=${ifDefined(color)}>${recordIcon(icon)}</div>` : undefined}
      <div class="texts"><div class="title"><div class=${text}>${content}</div>${badge && !below ? html`<div class="badge">${badge}</div>` : undefined}</div>${badge && below ? html`<div class="about"><div class="badge" title=${ifDefined(typeof badge == "string" ? badge : undefined)}>${badge}</div>${about}</div>` : about}</div>`
  }

  /** The field without the texts that are shown in the header. */
  private cellDefinition(field: FieldDefinition, properties: object = {}): FieldDefinition {
    return { ...field, label: undefined, helpText: undefined, ariaLabel: field.ariaLabel || (typeof field.label == "string" ? field.label : field.name), ...properties }
  }

  private renderInput(field: FieldDefinition, row: Row): TemplateResult | undefined {
    const changed = (e: FieldChangeEvent<any> | FieldInputEvent<any>) => this.cellChanged(e, row, field.name!)
    // Records that already exist are not changed by displaying them
    const definition = this.cellDefinition(field, row.index === undefined ? { default: undefined } : {})
    return createField({ library: this.library, context: this.rowContext(row), settings: this.settings, definition, value: getPath(row.record, field.name!), parentPath: `${this.path()}.${row.path}`, errors: this.errors, clickHandler: this.clicked, inputHandler: changed, changeHandler: changed, invalidHandler: this.invalid })
  }

  /** The value of the record as it is read, not as an input. Fields for display are used as they are. */
  private renderValue(name: string | undefined, row: Row): unknown {
    const value = name ? getPath(row.record, name) : undefined
    const field = this.fields.find(field => field.name == name) as (FieldDefinition & { options?: Option[], buttons?: ButtonFieldDefinition[] }) | undefined
    const type = field?.type || "label"
    const display = (definition: FieldDefinition) => createField({ library: this.library, context: this.rowContext(row), settings: this.settings, definition: this.cellDefinition(definition), value, parentPath: `${this.path()}.${row.path}`, changeHandler: stop, inputHandler: stop, clickHandler: this.clicked })
    if (field && type != "label" && (findComponent(type, this.library)?.focusable === false || type == "button" || type == "link")) {
      return display(field)
    }
    if (value === undefined || value === null || value === "" || value === false) {
      return undefined
    }
    if (value === true) {
      return html`<span role="img" aria-label=${translate("formsey.table.yes")}>${getIcon("Checkmark")}</span>`
    }
    if (type == "password") {
      return "••••••"
    }
    if (type == "date" || type == "datetime") {
      return display({ type: "dateFormat", name, dateStyle: "medium", ...type == "datetime" && { timeStyle: "short" } } as FieldDefinition)
    }
    // Most columns are plain texts, which do not need a field for each of thousands of records
    const text = (value: any) => {
      const option = field?.options?.find(option => optionValue(option) === value)
      const button = field?.buttons?.find(button => button.name === value)
      return option ? optionLabel(option) : button?.text || button?.tooltip || value
    }
    const values = Array.isArray(value) ? value : [value]
    if (values.every(value => typeof value != "object")) {
      return values.map(text).join(", ")
    }
    return field ? display({ ...field, disabled: true } as FieldDefinition) : nothing
  }

  /** Below the table: adding rows, what is selected, the actions and the pages. */
  private renderToolbar(rowCount: number, start: number): TemplateResult | undefined {
    const { actions = [], selections = [], addRows, addText, max = Infinity, source } = this.definition!
    const count = this.selected.length
    const addable = this.editing && addRows && (!!source || this.data.length + this.givenCount < max)
    const fields: FieldDefinition[] = [...selections.map(action => this.createSelectionAction(action, count)), ...actions.map(action => this.applyRule(action, count))]
    const length = this.pageLength || 0
    const more = this.loader.more || this.loader.loading
    const first = start == 0, last = start + length >= rowCount && !more
    if (this.pagedByButtons && !(first && last)) {
      const button = (name: string, icon: string, text: string, disabled: boolean) => ({ type: "button", name, icon, tooltip: translate("formsey.table." + text), disabled } as ButtonFieldDefinition)
      fields.push(button("start", "Start", "start", first), button("prev", "Previous", "previous", first), button("next", "Next", "next", last || this.loader.loading), ...more ? [] : [button("end", "End", "end", last)])
    }
    const definition = { type: "form", fields, layout: { xs: { formatter: "flex", horizontal: "right" } as FlexLayout } } as FormDefinition
    return addable || fields.length || (this.multiple && count) ? html`<div class="footer">
      ${addable ? html`<button type="button" class="fs-add" aria-label=${ifDefined(addText ? undefined : translate("formsey.table.add"))} title=${ifDefined(addText ? undefined : translate("formsey.table.add"))} @click=${this.addRow}>${getIcon("Plus")}${addText ? html`<span>${addText}</span>` : undefined}</button>` : undefined}
      ${this.multiple && count ? html`<span class="selection" role="status">${translate("formsey.table.selected", { count })}</span>` : undefined}
      ${fields.length ? createField({ library: this.library, context: this.context, settings: this.settings, definition, parentPath: this.path(), errors: this.errors, clickHandler: this.actionClicked, changeHandler: stop, inputHandler: stop, invalidHandler: this.invalid }) : undefined}
    </div>` : undefined
  }

  /** Disables a button as long as the number of selected rows does not fit. */
  private applyRule<A extends ButtonFieldDefinition | DialogSectionFieldDefinition>(action: A & SelectionRule, count: number): A {
    if (selectionFits(action.selection, count)) {
      return action
    }
    const { trigger } = action as DialogSectionFieldDefinition
    return trigger ? { ...action, trigger: { ...trigger, disabled: true } } : { ...action, disabled: true }
  }

  /** Disables the action without a selection and asks for confirmation otherwise. */
  private createSelectionAction(action: DialogSectionFieldDefinition & SelectionRule, count: number): FieldDefinition {
    const name = action.trigger?.tooltip || (typeof action.trigger?.text == "string" ? action.trigger.text : action.name) || ""
    const [question, ...fields] = action.fields?.length ? action.fields : [{ type: "label" }]
    const message = translate("formsey.table.confirm", { action: name, count })
    return {
      ...action,
      trigger: action.trigger && { ...action.trigger, disabled: action.trigger.disabled || !selectionFits(action.selection ?? true, count) },
      fields: [{ ...question, default: question.default ?? (question.type == "markdown" ? message : message.replaceAll("*", "")) }, ...fields]
    } as DialogSectionFieldDefinition
  }

  protected updated() {
    this.placeSearch()
    const rowCount = this.rows.length
    if (this.pagedByButtons && this.loader.ready && rowCount < this.pageStart + this.pageLength!) {
      // The page is not complete yet
      this.load()
    }
    this.observe()
    // Only the buttons of the current row are reached with the tab key
    if (!this.editing && this.definition?.rowActions?.length) {
      // Asks once for all rows: within each of them it takes the browser longer the more rows there are
      this.updateComplete.then(() => this.renderRoot.querySelectorAll<HTMLElement>(":scope>.lfw>section>.results>.rows>.row>.actions button").forEach(button => button.tabIndex = button.closest<HTMLElement>(".row")!.tabIndex))
    }
  }

  /** Whether scrolling to the end shows more rows. */
  private get canShowMore(): boolean {
    if (!this.definition || this.pagedByButtons) {
      return false
    }
    return this.definition.source ? this.loader.ready : !!this.pageLength && this.rows.length > this.pageLength * this.pagesShown
  }

  private showMore() {
    if (this.canShowMore) {
      if (this.definition!.source) {
        this.load()
      } else {
        this.pagesShown++
      }
    }
  }

  private observe() {
    const end = this.renderRoot.querySelector(":scope>.lfw>section>.results>.end")
    if (end) {
      // Observing it again tells whether the end is still visible after a page has been added
      this.endObserver?.unobserve(end)
      if (this.canShowMore) {
        this.endObserver?.observe(end)
      }
    }
  }

  /** Asks the source again, e.g. after the changes have been saved. Keeps the value. */
  public async reload(): Promise<void> {
    if (this.definition?.source) {
      this.loader.replacing = true
      await this.load()
    }
  }

  /** Loads the next page or, after the search has changed, the first one. */
  private async load(): Promise<void> {
    const { source, parameters, query } = this.definition!
    const first = this.loader.replacing
    const filters = Object.fromEntries(Object.entries(this.filters).filter(([, text]) => text))
    const loaded = await this.loader.load(source, {
      search: this.query ?? query ?? undefined, filters: Object.keys(filters).length ? filters : undefined,
      parameters, sortedBy: this.sorting?.name, sortDirection: this.sorting?.direction, length: this.pageLength!
    }, (items, start) => {
      const count = first ? 0 : this.given.length
      const given = first ? [] : [...this.given]
      const keys = new Set(given.map(({ key }) => key))
      items.forEach((record, index) => {
        const key = this.givenKey(record, start + index)
        // Records may move to the next page while the user is scrolling
        if (!keys.has(key)) {
          keys.add(key)
          given.push({ key, record })
          this.known.set(key, record)
        }
      })
      this.given = given
      return given.length - count
    })
    if (loaded && first) {
      this.preselect()
    }
  }

  /** Takes over the records of the definition in the order the user has chosen. */
  private showItems(items: TableRecord[]) {
    const first = this.known.size == 0
    const given = items.map((record, index) => ({ key: this.givenKey(record, index), record }))
    given.forEach(({ key, record }) => this.known.set(key, record))
    const records = given.map(({ key, record }) => this.value?.changes?.[key] ?? record)
    this.given = this.sorting ? sortOrder(records, this.sorting.name, this.sorting.direction, this.definition!.group).map(index => given[index]) : given
    if (first) {
      this.updateComplete.then(() => this.preselect())
    }
  }

  /** Selects the first record if the user has not selected one that is visible. */
  private preselect() {
    if (!this.definition?.preselect || !this.definition.selectable || this.editing || this.multiple || this.locked) {
      return
    }
    const selected = this.selected[0]
    const rows = this.rows
    // A value of the application may belong to a record that has not been loaded yet
    if (selected === undefined || (this.known.has(selected) && !rows.some(row => row.key === selected))) {
      const first = rows[0]
      if (first?.key !== selected) {
        this.current = first?.id
        this.commit({ ...this.value, selections: first ? [first.key] : [] })
      }
    }
  }

  /** Without a selection it is the number of rows that counts. */
  protected isEmpty(): boolean {
    const { mode, selectable, source } = this.definition!
    return mode == "readonly" ? !!selectable && this.selected.length == 0 : !source && this.data.length + this.givenCount == 0
  }

  protected get requiredMessage() {
    return translate(this.definition?.mode == "readonly" ? "formsey.requiredSelection" : "formsey.table.required")
  }

  public focusField(path: string = this.path()): boolean {
    const row = this.editing ? undefined : this.rowElements.find(row => row.tabIndex == 0)
    if (row && path === this.path()) {
      row.focus()
      return true
    }
    return super.focusField(path)
  }

  /** Start of the page that is shown. The last one may have become shorter. */
  private visiblePage(rowCount: number): number {
    return this.loader.more || this.loader.loading ? this.pageStart : Math.min(this.pageStart, this.lastPage(rowCount))
  }

  private lastPage(rowCount: number): number {
    const length = this.pageLength || 0
    return length > 0 && rowCount > 0 ? Math.floor((rowCount - 1) / length) * length : 0
  }

  protected actionClicked(e: FieldClickEvent) {
    if (!(e instanceof CustomEvent)) {
      return
    }
    e.stopPropagation()
    const length = this.pageLength || 0
    const last = this.lastPage(this.rows.length)
    const start = this.visiblePage(this.rows.length)
    const targets: { [action: string]: number } = { start: 0, prev: start - length, next: start + length, end: last }
    const pageStart = this.pagedByButtons ? targets[e.detail.name?.split(".").pop() || ""] : undefined
    if (pageStart === undefined) {
      this.dispatchEvent(new FieldClickEvent(e.detail.name, e.detail.value, e.bubbles, e.closeable, e))
    } else {
      this.pageStart = Math.max(0, pageStart)
    }
  }

  private rowActionClicked(e: FieldClickEvent, name: string | undefined, row: Row) {
    if (e instanceof CustomEvent) {
      e.stopPropagation()
      this.dispatchEvent(new FieldClickEvent(joinPath(this.path(), name), row.record, undefined, undefined, e))
    }
  }

  /** Adds an empty row and shows it, even if there is a search. */
  protected async addRow(e: Event) {
    e.stopPropagation()
    const data = [...this.data, {}]
    this.query = undefined
    this.filters = {}
    if (!this.definition!.source) {
      this.sorting = undefined
    }
    this.commit(this.withData(data))
    await this.updateComplete
    const position = this.rows.findIndex(row => row.index === data.length - 1)
    if (this.pageLength) {
      const page = Math.floor(position / this.pageLength)
      this.pageStart = page * this.pageLength
      this.pagesShown = Math.max(this.pagesShown, page + 1)
    }
    await this.updateComplete
    const path = `${this.path()}.data[${data.length - 1}]`
    this.nestedFields().filter(field => field.parentPath === path).some(field => field.focusField(field.path()))
  }

  protected async removeRow(e: Event, row: Row) {
    e.stopPropagation()
    const buttons = () => [...this.renderRoot.querySelectorAll<HTMLElement>(".row .fs-remove")]
    const position = buttons().indexOf(e.currentTarget as HTMLElement)
    if (row.index !== undefined) {
      this.commit(this.arrange(this.data.map((record, i) => i).filter(i => i != row.index)))
    } else {
      const { [row.key]: removed, ...changes } = this.value?.changes || {}
      this.dropErrors(joinPath(this.path(), row.path))
      this.commit({ ...this.value, changes, removed: [...this.value?.removed || [], row.key], ...this.value?.selections && { selections: this.selected.filter(key => key !== row.key) } })
    }
    await this.updateComplete;
    (buttons()[Math.min(position, buttons().length - 1)] || this.renderRoot.querySelector<HTMLElement>(".footer>.fs-add"))?.focus()
  }

  /** Moves a row. The positions are those of the visible rows of the value. */
  private moveRow(from: number, to: number) {
    const visible = this.pagedByButtons ? this.rows.slice(this.visiblePage(this.rows.length)) : this.rows
    const first = visible.find(row => row.index !== undefined)?.index ?? 0
    const order = this.data.map((record, index) => index)
    order.splice(first + to, 0, ...order.splice(first + from, 1))
    this.commit(this.arrange(order))
    this.sorting = undefined
  }

  private sort(e: Event, name: string) {
    e.stopPropagation()
    const direction = nextDirection(name, this.sorting?.name, this.sorting?.direction)
    this.sorting = { name, direction }
    // The rows must not move while they are being edited, so it is their order in the value that changes
    if (this.editing && this.data.length > 1) {
      this.commit(this.arrange(sortOrder(this.data, name, direction, this.definition!.group)))
    }
  }

  /** The value with other records of its own. */
  private withData(data: TableRecord[]): Records {
    return { ...this.value, data: fromRecords(data, this.definition || {}) }
  }

  /** The value with other positions for its rows. Rows that are not part of the order are removed. */
  private arrange(order: number[]): Records {
    const data = this.data
    const keys = data.map((record, index) => this.dataKey(record, index))
    const value = this.withData(order.map(index => data[index]))
    if (value.selections) {
      // Rows without a key are selected by their position
      value.selections = value.selections.flatMap(key => {
        const from = keys.indexOf(key)
        const to = order.indexOf(from)
        return from == -1 ? [key] : to == -1 ? [] : [this.dataKey(data[from], to)]
      })
    }
    this.ids = order.map(index => this.ids[index])
    // The errors belong to the previous positions
    this.dropErrors(joinPath(this.path(), "data"))
    this.dropHidden(joinPath(this.path(), "data"))
    return value
  }

  private cellChanged(e: FieldChangeEvent<any> | FieldInputEvent<any>, row: Row, name: string) {
    e.stopPropagation()
    const data = this.data
    // Several cells of a row may change at once
    const latest = row.index === undefined ? this.value?.changes?.[row.key] ?? row.record : data[row.index]
    const record = structuredClone(latest ?? {})
    setPath(record, name, e.detail.value)
    this.editedRow = row.id
    this.value = row.index === undefined ? { ...this.value, changes: { ...this.value?.changes, [row.key]: record } } : this.withData(data.map((other, i) => i == row.index ? record : other))
    this.passOn(e, this.value)
  }

  private selectRows(rows: Row[], select: boolean) {
    if (!this.locked) {
      const keys = new Set(rows.map(row => row.key))
      const others = this.selected.filter(key => !keys.has(key))
      this.commit({ ...this.value, selections: select ? [...others, ...keys] : others })
    }
  }

  private select(row: Row) {
    this.current = row.id
    if (!this.definition?.selectable || this.locked || this.loader.replacing) {
      return
    }
    if (this.multiple) {
      this.selectRows([row], !this.selected.includes(row.key))
    } else if (this.selected[0] !== row.key) {
      this.commit({ ...this.value, selections: [row.key] })
    }
  }

  /** Whether selecting a row is something else than reaching it with the arrow keys, see `selectOnFocus`. */
  private get choosing(): boolean {
    const { selectable, selectOnFocus } = this.definition!
    return !!selectable && selectOnFocus === false && !this.multiple
  }

  /** Selects a row with a click or a key that does not only move the focus. */
  private choose(row: Row) {
    this.select(row)
    if (this.choosing && !this.locked) {
      this.accept(row)
    }
  }

  private accept(row: Row) {
    if (!this.disabled && !this.loader.replacing) {
      this.dispatchEvent(new FieldClickEvent(joinPath(this.path(), "accept"), row.record))
    }
  }

  private rowClicked(e: Event, row: Row) {
    if (!isAction(e)) {
      e.stopPropagation();
      (<HTMLElement>e.currentTarget).focus()
      this.choose(row)
    }
  }

  private rowDoubleClicked(e: Event, row: Row) {
    // If the user chooses, the clicks have done it already
    if (!isAction(e) && !this.multiple && !this.choosing) {
      this.accept(row)
    }
  }

  private keyDown(e: KeyboardEvent) {
    const elements = this.editing ? [] : this.rowElements
    const index = elements.indexOf(e.target as HTMLElement)
    if (index == -1 || e.ctrlKey || e.altKey || e.metaKey) {
      // Within an input or one of the buttons
      return
    }
    const rowOf = (element: HTMLElement) => this.rows.find(row => String(row.key) === element.dataset.key)
    const row = rowOf(elements[index])!
    let next: number | undefined
    switch (e.key) {
      case "ArrowUp":
        next = index - 1
        break;
      case "ArrowDown":
        next = index + 1
        break;
      case "Home":
        next = 0
        break;
      case "End":
        next = elements.length - 1
        break;
      case " ":
        this.choose(row)
        break;
      case "Enter":
        this.choosing ? this.choose(row) : this.accept(row)
        break;
      default:
        return;
    }
    e.preventDefault()
    e.stopPropagation()
    if (next == -1) {
      this.renderRoot.querySelector<HTMLElement>(".filters input")?.focus()
    } else if (next !== undefined && elements[next]) {
      elements[next].focus()
      const target = rowOf(elements[next])
      if (!this.multiple && !this.choosing && target) {
        this.select(target)
      }
    }
  }

  /** Opens or closes the search field over the name of a column. The other ones stay as they are. */
  private async toggleSearch(e: Event, name: string) {
    e.stopPropagation()
    const cell = (e.currentTarget as HTMLElement).closest(".cell")!
    const open = !this.searching.includes(name)
    if (open) {
      this.searching = [...this.searching, name]
    } else {
      this.endSearch(name)
    }
    await this.updateComplete
    cell.querySelector<HTMLElement>(open ? ".filters input" : ".fs-search")?.focus()
    // Together with the button to close it
    cell.querySelector(".filters")?.scrollIntoView({ block: "nearest", inline: "nearest" })
  }

  /** Closes a search field and removes its text. */
  private endSearch(name: string) {
    clearTimeout(this.searchTimers.get(name))
    this.searching = this.searching.filter(other => other !== name)
    if (!name) {
      this.query = undefined
    } else if (this.filters[name]) {
      this.filters = { ...this.filters, [name]: "" }
    }
  }

  /**
   * In a narrow column the search field covers its neighbours. It must not end outside of the table, so in the last
   * columns it starts further in front, together with its magnifier.
   */
  private placeSearch() {
    // As wide as all columns, also if the table is scrolled
    const head = this.searching.length ? this.renderRoot.querySelector(":scope>.lfw>section>.results>.rows>.head") : undefined
    if (!head) {
      return
    }
    const fixed = head.querySelector(":scope>.line>.fixed")
    const rtl = getComputedStyle(head).direction == "rtl"
    /** How far the first element starts or ends after the second one. */
    const distance = (first: Element, second: Element, end: boolean) => {
      const a = first.getBoundingClientRect(), b = second.getBoundingClientRect()
      return rtl ? (end ? b.left - a.left : b.right - a.right) : (end ? a.right - b.right : a.left - b.left)
    }
    head.querySelectorAll<HTMLElement>(".filters").forEach(field => {
      const cell = field.parentElement!
      cell.style.removeProperty("--fs-search-shift")
      const covered = !fixed || fixed.contains(cell) ? 0 : fixed.getBoundingClientRect().width
      const before = distance(field, cell.querySelector(".fs-search")!, false)
      cell.style.setProperty("--fs-search-room", `${head.closest(".results")!.clientWidth - covered - before}px`)
      cell.style.setProperty("--fs-search-shift", `${Math.max(0, distance(field, head, true))}px`)
      // Scrolled into view together with the magnifier and not below the fixed columns
      field.style.scrollMarginInlineStart = `${covered + before}px`
    })
  }

  private searched(e: FieldInputEvent<string> | FieldChangeEvent<string>, name: string) {
    e.stopPropagation()
    // The browser reports the text once more when the field is removed
    if (!this.searching.includes(name)) return
    const text = e.detail.value || ""
    clearTimeout(this.searchTimers.get(name))
    this.searchTimers.set(name, setTimeout(() => this.applySearch(name, text), e.type == "input" && this.definition?.source ? SEARCH_DELAY : 0))
  }

  private applySearch(name: string, text: string) {
    if (!name) {
      this.query = text
    } else if ((this.filters[name] || "") !== text) {
      this.filters = { ...this.filters, [name]: text }
    }
  }

  private searchKeyDown(e: KeyboardEvent, name: string) {
    const input = e.composedPath()[0]
    if (e.key == "ArrowDown" && !this.editing) {
      this.rowElements.find(row => row.tabIndex == 0)?.focus()
    } else if (e.key == "Escape") {
      this.toggleSearch(e, name)
    } else if (e.key != "Enter" || e.isComposing || !(input instanceof HTMLInputElement)) {
      return
    } else {
      // Searches at once instead of submitting the form
      input.dispatchEvent(new Event("change", { bubbles: true }))
    }
    e.preventDefault()
    e.stopPropagation()
  }

  private retry(e: Event) {
    e.stopPropagation()
    this.load()
  }
}

function stop(e: Event) {
  e.stopPropagation()
}

/** Whether there is something to read or to click in the header of a column. */
function hasHeading({ column, field }: FieldColumn): boolean {
  return !!field.label || !!column.sortable
}

/** For the header: without a width of its own the column adapts to what it shows. */
function widthClass({ width }: Column): string {
  return width?.selection == "minmax" && (width.value?.minWidth || width.value?.maxWidth) ? "" : "auto"
}

/** The magnifier is above the icons of a column. The cells of other columns keep the room for it free. */
function searchClass({ icon, horizontal }: Column): string {
  return icon && horizontal != "center" && horizontal != "right" ? "searchable above" : "searchable"
}

/** Whether the event belongs to something within the row that reacts itself. */
function isAction(e: Event): boolean {
  return e.target instanceof Element && !!e.target.closest(".actions, a, button")
}

getLibrary("native").registerField("table", "formsey-table", "@formsey/fields-native/TableField", {
  nestedFields: (definition: TableFieldDefinition) => definition.fields || [],
  valueKeys: ["data", "changes", "removed", "selections"]
})
