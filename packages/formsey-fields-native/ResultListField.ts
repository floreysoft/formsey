import { ButtonFieldDefinition, createField, customField, DataSource, FieldChangeEvent, FieldClickEvent, FieldInputEvent, getDataSource, getIcon, getLibrary, getPath, joinPath, LabeledField, resolveIcon, ResultColumn, ResultItem, ResultListFieldDefinition, StringFieldDefinition, translate } from '@formsey/core';
import { html, PropertyValues, TemplateResult } from "lit";
import { state } from "lit/decorators.js";
import { classMap } from 'lit/directives/class-map.js';
import { guard } from 'lit/directives/guard.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { repeat } from 'lit/directives/repeat.js';
import './ButtonField';
import { cssSize } from './helpers';
import './SearchField';

/** Waits for the user to finish typing before the source is asked. */
const SEARCH_DELAY = 300

type Row = { key: string, item: ResultItem }

/**
 * `<formsey-result-list>`, field type `resultList`: Records from a data source
 * that are loaded while the user scrolls. The value is the key of the selected
 * record or, with `multiselect`, an array of keys.
 *
 * The field does not know where the records come from: the application provides
 * a function with `registerDataSource`, the definition refers to it by name.
 *
 * Fires click events with the path of the field and
 *
 * - `accept` if a record is double-clicked or confirmed with Enter
 * - the name of an action if its button in the row is clicked
 *
 * with the record as value.
 */
@customField("formsey-result-list")
export class ResultListField extends LabeledField<ResultListFieldDefinition, string | string[]> {
  static group = true

  @state()
  private rows: Row[] = []

  @state()
  private loading = false

  @state()
  private failed = false

  /** The text entered into the search box. */
  @state()
  private query: string | undefined

  /** The row that can be reached with the tab key. */
  @state()
  private current: string | undefined

  /** The width of the list, which decides about the columns. */
  @state()
  private width = 0

  /** All records that have been loaded, so that a selection survives another search. */
  private known = new Map<string, ResultItem>()
  /** Identifies what the rows have been loaded for. */
  private request: { source: string | DataSource | undefined, parameters: string, query: string } | undefined
  private cursor: string | undefined
  /** Number of records received, including duplicates. */
  private received = 0
  private more = false
  /** The next page replaces the rows. */
  private replacing = false
  private abort: AbortController | undefined
  private searchTimer: ReturnType<typeof setTimeout> | undefined
  private endObserver: IntersectionObserver | undefined
  private resizeObserver: ResizeObserver | undefined

  /** The records loaded so far. */
  public get items(): ResultItem[] {
    return this.rows.map(row => row.item)
  }

  /** The selected records, as far as they have been loaded. */
  public get selectedItems(): ResultItem[] {
    return this.selected.map(key => this.known.get(key)).filter(item => item !== undefined)
  }

  private get selected(): string[] {
    return Array.isArray(this.value) ? this.value : this.value === undefined || this.value === null ? [] : [this.value]
  }

  private get rowElements(): HTMLElement[] {
    return [...this.renderRoot.querySelectorAll<HTMLElement>(".results>.rows>.row")]
  }

  /** The columns there is enough room for. */
  private get columns(): ResultColumn[] {
    return (this.definition?.columns || [{ field: "label" }]).filter(column => !column.minWidth || !this.width || this.width >= column.minWidth)
  }

  connectedCallback() {
    super.connectedCallback()
    this.endObserver = new IntersectionObserver(entries => {
      if (entries[entries.length - 1].isIntersecting && this.more && !this.loading && !this.failed) {
        this.load()
      }
      // The second margin is for lists that scroll in a box of their own
    }, { rootMargin: "200px", scrollMargin: "200px" } as IntersectionObserverInit)
    this.resizeObserver = new ResizeObserver(entries => this.width = Math.round(entries[entries.length - 1].contentRect.width))
    if (this.hasUpdated) {
      this.observe()
      if (this.replacing || this.loading) {
        // Has been interrupted when the field was removed
        this.loading = false
        this.load()
      }
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    clearTimeout(this.searchTimer)
    this.abort?.abort()
    this.abort = undefined
    this.endObserver?.disconnect()
    this.resizeObserver?.disconnect()
  }

  protected willUpdate(changedProperties: PropertyValues) {
    if (!this.definition) {
      return
    }
    const { source, items, parameters, query } = this.definition
    if (changedProperties.has("definition") && this.query !== undefined && (<ResultListFieldDefinition | undefined>changedProperties.get("definition"))?.query !== query) {
      this.query = undefined
    }
    if (!source) {
      if (!this.request || changedProperties.has("definition") || changedProperties.has("query")) {
        this.request = { source, parameters: "", query: "" }
        this.showItems(items || [])
      }
      return
    }
    const request = { source, parameters: JSON.stringify(parameters ?? {}), query: this.query ?? query ?? "" }
    const previous = this.request
    if (!previous || previous.source !== request.source || previous.parameters !== request.parameters || previous.query !== request.query) {
      this.request = request
      const otherRecords = previous && (previous.source !== request.source || previous.parameters !== request.parameters)
      if (otherRecords && !changedProperties.has("value") && this.selected.length > 0) {
        // The user must not go on with a record that is not visible anymore
        this.updateComplete.then(() => this.commit(undefined))
      }
      this.replacing = true
      this.load()
    }
  }

  renderField(): TemplateResult | undefined {
    if (!this.definition) {
      return
    }
    const { search, multiselect, height, emptyText, actions, group } = this.definition
    const columns = this.columns
    const selectable = this.definition.selectable !== false
    const selected = this.selected
    const keysSelected = new Set(selected)
    const keys = this.rows.map(row => row.key)
    const current = [this.current, ...selected].find(key => key !== undefined && keys.includes(key)) ?? keys[0]
    const headers = columns.some(column => column.label)
    const tracks = [...selectable && multiselect ? ["max-content"] : [], ...columns.map(column => column.width ? cssSize(column.width) : column.type == "image" || column.type == "icon" ? "max-content" : "minmax(0, 1fr)"), ...actions?.length ? ["max-content"] : []]
    const pending = this.loading && (this.rows.length == 0 || !this.replacing)
    let previousGroup: unknown
    return html`${search ? html`<div class="search" @keydown=${this.searchKeyDown}>${createField({ library: this.library, context: this.context, settings: this.settings, definition: { type: "search", placeholder: translate("formsey.search"), ariaLabel: translate("formsey.search"), autocomplete: "off", disabled: this.disabled } as StringFieldDefinition, value: this.query ?? this.definition.query, parentPath: this.path(), inputHandler: this.searched, changeHandler: this.searched })}</div>` : undefined}
      <div class=${classMap({ results: true, scroll: !!height, busy: this.loading && this.replacing })} style=${ifDefined(height ? `height:${cssSize(height)}` : undefined)}>
        ${this.rows.length ? html`<div class="rows" role="grid" aria-labelledby=${ifDefined(this.labelledBy)} aria-label=${ifDefined(this.accessibleName)} aria-describedby=${ifDefined(this.describedBy)} aria-multiselectable=${ifDefined(selectable && multiselect ? "true" : undefined)} aria-busy=${this.loading ? "true" : "false"} aria-rowcount=${ifDefined(this.more ? "-1" : undefined)} style="grid-template-columns:${tracks.join(" ")}" @keydown=${this.keyDown}>
          ${headers ? html`<div class="head" role="row">${selectable && multiselect ? html`<div class="cell" role="gridcell"></div>` : undefined}${columns.map(column => column.label ? html`<div class="cell" role="columnheader">${column.label}</div>` : html`<div class="cell" role="gridcell"></div>`)}${actions?.length ? html`<div class="cell" role="gridcell"></div>` : undefined}</div>` : undefined}
          ${repeat(this.rows, row => row.key, row => {
            const name = group ? getPath(row.item, group) : undefined
            const heading = group && name !== previousGroup && name ? html`<div class="group" role="row"><div role="gridcell" aria-colspan=${tracks.length}>${name}</div></div>` : undefined
            previousGroup = name
            // Only the rows that have changed are rendered, there may be thousands of them
            const isSelected = keysSelected.has(row.key), isCurrent = row.key === current
            return html`${heading}${guard([row.item, this.definition, columns.length, isSelected, isCurrent], () => this.renderRow(row, columns, selectable, isSelected, isCurrent))}`
          })}
        </div>` : undefined}
        <div class="state" role="status">${pending ? html`<span class="spinner"></span>${translate("formsey.resultList.loading")}` : !this.loading && !this.failed && this.rows.length == 0 ? this.request?.query ? translate("formsey.noResults") : emptyText || translate("formsey.resultList.empty") : undefined}</div>
        ${this.failed ? html`<div class="failure" role="alert">${translate("formsey.resultList.failed")}<button type="button" @click=${this.retry}>${translate("formsey.resultList.retry")}</button></div>` : undefined}
        <div class="end"></div>
      </div>`
  }

  private renderRow({ key, item }: Row, columns: ResultColumn[], selectable: boolean, selected: boolean, current: boolean): TemplateResult {
    const { multiselect, actions } = this.definition!
    return html`<div class=${classMap({ row: true, selected, selectable })} role="row" tabindex=${current ? "0" : "-1"} data-key=${key} aria-selected=${ifDefined(selectable ? (selected ? "true" : "false") : undefined)} aria-disabled=${ifDefined(this.disabled ? "true" : undefined)} @focusin=${() => this.current = key} @click=${(e: Event) => this.rowClicked(e, key)} @dblclick=${(e: Event) => this.rowDoubleClicked(e, item)}>
      ${selectable && multiselect ? html`<div class="cell" role="gridcell"><div class="mark">${selected ? getIcon("Checkmark") : undefined}</div></div>` : undefined}
      ${columns.map(column => html`<div class="cell ${column.type || "text"}" role="gridcell">${this.renderCell(column, item)}</div>`)}
      ${actions?.length ? html`<div class="cell actions" role="gridcell">${actions.map(action => this.renderAction(action, item))}</div>` : undefined}
    </div>`
  }

  private renderCell(column: ResultColumn, item: ResultItem): unknown {
    const value = getPath(item, column.field)
    if (value === undefined || value === null || value === "") {
      return undefined
    }
    if (column.type == "image") {
      return html`<img src=${value} alt="" loading="lazy" referrerpolicy="no-referrer">`
    }
    if (column.type == "icon") {
      return resolveIcon(value)
    }
    const badge = column.badge ? getPath(item, column.badge) : undefined
    const description = column.description ? getPath(item, column.description) : undefined
    return html`<div class="title"><span class="text">${value}</span>${badge ? html`<span class="badge">${badge}</span>` : undefined}</div>${description ? html`<div class="description">${description}</div>` : undefined}`
  }

  /** The record may hide the button or change its properties. */
  private renderAction(action: ButtonFieldDefinition, item: ResultItem): TemplateResult | undefined {
    const changes = action.name ? item.actions?.[action.name] : undefined
    if (changes === false) {
      return undefined
    }
    const definition = { ...action, ...changes, type: "button", buttonType: "button", name: action.name } as ButtonFieldDefinition
    return createField({ library: this.library, context: this.context, settings: this.settings, definition: { ...definition, disabled: definition.disabled || this.disabled } as ButtonFieldDefinition, parentPath: this.path(), clickHandler: e => this.actionClicked(e, action.name, item) })
  }

  protected updated() {
    this.observe()
    // Only the buttons of the current row are reached with the tab key
    if (this.definition?.actions?.length) {
      this.updateComplete.then(() => this.rowElements.forEach(row => row.querySelectorAll<HTMLElement>(".actions button").forEach(button => button.tabIndex = row.tabIndex)))
    }
  }

  private observe() {
    const results = this.renderRoot.querySelector(":scope>.lfw>.results")
    const end = results?.querySelector(":scope>.end")
    if (results) {
      this.resizeObserver?.observe(results)
    }
    if (end) {
      // Observing it again tells whether the end is still visible after a page has been added
      this.endObserver?.unobserve(end)
      if (this.more && !this.loading && !this.failed) {
        this.endObserver?.observe(end)
      }
    }
  }

  /** Asks the source again, e.g. after a record has been changed. Keeps the selection. */
  public async reload(): Promise<void> {
    if (this.definition?.source) {
      this.replacing = true
      await this.load()
    }
  }

  /** Loads the next page or, after the query has changed, the first one. */
  private async load(): Promise<void> {
    this.abort?.abort()
    const abort = this.abort = new AbortController()
    const first = this.replacing
    if (first) {
      this.cursor = undefined
      this.received = 0
    }
    this.loading = true
    this.failed = false
    const { source, parameters, pageLength = 50 } = this.definition!
    try {
      const load = typeof source == "string" ? getDataSource(source) : source
      if (!load) {
        throw new Error(`No data source has been registered for "${source}"`)
      }
      const page = await load({ search: this.request?.query || undefined, parameters, cursor: this.cursor, start: this.received, length: pageLength, signal: abort.signal })
      if (this.abort !== abort) {
        // Something else has been requested in the meantime
        return
      }
      const items = page?.items || []
      const cursor = page?.cursor ?? undefined
      const count = first ? 0 : this.rows.length
      this.addRows(items, first)
      // Sources that do not get any further must not be asked forever
      const progress = this.rows.length > count || (cursor !== undefined && cursor !== this.cursor)
      this.more = progress && (page?.more ?? cursor !== undefined)
      this.cursor = cursor
      this.received += items.length
      this.replacing = false
      this.loading = false
      if (first) {
        this.preselect()
      }
    } catch (error) {
      if (this.abort === abort) {
        console.error(error)
        this.loading = false
        this.failed = true
        if (first) {
          this.rows = []
          this.more = false
        }
      }
    }
  }

  /** Records that are part of the definition are searched here. */
  private showItems(items: ResultItem[]) {
    const query = (this.query ?? this.definition?.query ?? "").toLowerCase()
    this.request!.query = query
    const fields = (this.definition?.columns || [{ field: "label" } as ResultColumn]).filter(column => column.type != "image" && column.type != "icon").flatMap(column => [column.field, column.badge, column.description])
    const started = this.known.size > 0
    items.forEach((item, index) => this.known.set(this.keyOf(item, index), item))
    this.rows = []
    this.addRows(items, true, item => !query || fields.some(field => field && String(getPath(item, field) ?? "").toLowerCase().includes(query)))
    if (!started || query) {
      this.updateComplete.then(() => this.preselect())
    }
  }

  private addRows(items: ResultItem[], replace: boolean, filter: (item: ResultItem) => boolean = () => true) {
    const rows = replace ? [] : [...this.rows]
    const keys = new Set(rows.map(row => row.key))
    items.forEach((item, index) => {
      const key = this.keyOf(item, (replace ? 0 : this.received) + index)
      if (!keys.has(key) && filter(item)) {
        // Records may move to the next page while the user is scrolling
        keys.add(key)
        rows.push({ key, item })
        this.known.set(key, item)
      }
    })
    this.rows = rows
  }

  private keyOf(item: ResultItem, index: number): string {
    return String(getPath(item, this.definition?.key || "id") ?? index)
  }

  /** Selects the first record if the user has not selected one that is visible. */
  private preselect() {
    if (!this.definition?.preselect || this.definition.multiselect || this.definition.selectable === false || this.locked) {
      return
    }
    const selected = this.selected[0]
    // A value of the application may belong to a record that has not been loaded yet
    if (selected === undefined || (this.known.has(selected) && !this.rows.some(row => row.key === selected))) {
      const first = this.rows[0]?.key
      if (first !== selected) {
        this.current = first
        this.commit(first)
      }
    }
  }

  protected get requiredMessage() {
    return translate("formsey.requiredSelection")
  }

  protected focusControl(): boolean {
    const row = this.rowElements.find(row => row.tabIndex == 0)
    if (!this.definition?.search && row) {
      row.focus()
      return true
    }
    return super.focusControl()
  }

  private select(key: string) {
    this.current = key
    if (this.definition?.selectable === false || this.locked || this.replacing) {
      return
    }
    if (this.definition?.multiselect) {
      this.commit(this.selected.includes(key) ? this.selected.filter(other => other !== key) : [...this.selected, key])
    } else if (this.value !== key) {
      this.commit(key)
    }
  }

  private accept(item: ResultItem) {
    if (!this.disabled && !this.replacing) {
      this.dispatchEvent(new FieldClickEvent(joinPath(this.path(), "accept"), item))
    }
  }

  private rowClicked(e: Event, key: string) {
    e.stopPropagation()
    if (!isAction(e)) {
      (<HTMLElement>e.currentTarget).focus()
      this.select(key)
    }
  }

  private rowDoubleClicked(e: Event, item: ResultItem) {
    if (!isAction(e) && !this.definition?.multiselect) {
      this.accept(item)
    }
  }

  private actionClicked(e: FieldClickEvent, name: string | undefined, item: ResultItem) {
    if (e instanceof CustomEvent) {
      e.stopPropagation()
      this.dispatchEvent(new FieldClickEvent(joinPath(this.path(), name), item))
    }
  }

  private keyDown(e: KeyboardEvent) {
    const elements = this.rowElements
    const index = elements.indexOf(e.target as HTMLElement)
    if (index == -1 || e.ctrlKey || e.altKey || e.metaKey) {
      // Within one of the buttons
      return
    }
    const row = this.rows[index]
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
        this.select(row.key)
        break;
      case "Enter":
        this.accept(row.item)
        break;
      default:
        return;
    }
    e.preventDefault()
    e.stopPropagation()
    if (next == -1) {
      this.renderRoot.querySelector<HTMLElement>(".search input")?.focus()
    } else if (next !== undefined && elements[next]) {
      elements[next].focus()
      if (!this.definition?.multiselect) {
        this.select(this.rows[next].key)
      }
    }
  }

  private searched(e: FieldInputEvent<string> | FieldChangeEvent<string>) {
    e.stopPropagation()
    const query = e.detail.value || ""
    clearTimeout(this.searchTimer)
    this.searchTimer = setTimeout(() => this.query = query, e.type == "input" ? SEARCH_DELAY : 0)
  }

  private searchKeyDown(e: KeyboardEvent) {
    if (e.key == "ArrowDown") {
      e.preventDefault()
      e.stopPropagation()
      this.rowElements.find(row => row.tabIndex == 0)?.focus()
    } else if (e.key == "Enter" && !e.isComposing) {
      // Never submits the form
      e.preventDefault()
      e.stopPropagation()
      clearTimeout(this.searchTimer)
      this.query = (<HTMLInputElement>e.composedPath()[0]).value
    }
  }

  private retry(e: Event) {
    e.stopPropagation()
    this.replacing = this.replacing || this.rows.length == 0
    this.load()
  }
}

/** Whether the event belongs to one of the buttons of a row. */
function isAction(e: Event): boolean {
  return e.target instanceof Element && !!e.target.closest(".actions, a, button")
}

getLibrary("native").registerField("resultList", "formsey-result-list", "@formsey/fields-native/ResultListField")
