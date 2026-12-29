import { createField, customField, drawIcon, drawOutline, FieldInputEvent, getLibrary, IconDrawing, IconFieldDefinition, LabeledField, OUTLINES, resolveIcon, StringFieldDefinition, translate } from '@formsey/core';
import '@formsey/fields-native/ButtonField';
import { moveFocus, popupStyle } from '@formsey/fields-native/helpers';
import { PopupController } from '@formsey/fields-native/Popup';
import '@formsey/fields-native/SearchField';
import { ICON_EXPAND } from '@formsey/fields-native/SelectField';
import { html, PropertyValues, TemplateResult } from "lit";
import { state } from "lit/decorators.js";
import { classMap } from 'lit/directives/class-map.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { Icon, IconLibrary } from './IconLibrary';

/** Icons per row, like in the style sheet. */
const COLUMNS = 8
/** Height of a row in pixels, like in the style sheet. */
const ROW = 40
/** Rows that are drawn above and below the visible ones. */
const MARGIN = 3
const MAX_RECENT = 2 * COLUMNS

/** The icons on the buttons of the groups. */
const GROUP_ICONS: { [group: string]: string } = {
  recent: "clock", general: "apps", people: "message-circle", documents: "file-text", arrows: "arrows-move", media: "photo", technology: "device-laptop",
  business: "shopping-cart", travel: "plane", nature: "leaf", symbols: "letter-case", brands: "trademark"
}

/** A line of the popup: the title of a group or some icons, `first` is the index of the first one. */
interface Row {
  group?: string
  first: number
  icons: Icon[]
}

const groupName = (group: string) => translate("formsey.icon." + group)
/** "mail-opened" is shown as "Mail opened". */
const readable = (name: string) => (name.charAt(0).toUpperCase() + name.substring(1)).replace(/-/g, " ")

/**
 * `<formsey-icon>`, field type `icon`: A button with the picked icon that opens
 * a popup with all icons: with a search, groups and the ones used recently. The
 * value contains the drawing, so whoever shows the icon does not need them all.
 * The name of a registered icon is accepted as value, too.
 */
@customField("formsey-icon")
export class IconField extends LabeledField<IconFieldDefinition, IconDrawing | string> {
  @state()
  private open = false
  @state()
  private iconLibrary: IconLibrary | undefined
  @state()
  private failed = false
  @state()
  private query = ""
  /** Index of the icon that is picked with Enter. */
  @state()
  private active = 0
  /** Index of the first visible row. */
  @state()
  private top = 0

  private rows: Row[] = []
  private groups: string[] = []
  /** The icons in the order they are shown, those used recently appear twice. */
  private icons: Icon[] = []

  constructor() {
    super()
    new PopupController(this, {
      isOpen: () => this.open,
      popup: () => this.renderRoot.querySelector<HTMLElement>(".popup"),
      anchor: () => this.trigger,
      close: restoreFocus => this.close(restoreFocus)
    })
  }

  private get trigger(): HTMLButtonElement | null {
    return this.renderRoot.querySelector<HTMLButtonElement>("#" + this.controlId)
  }

  private get iconName(): string | undefined {
    return typeof this.value == "string" ? this.value : this.value?.name
  }

  private get grid(): HTMLElement | null {
    return this.renderRoot.querySelector<HTMLElement>(".icons")
  }

  protected renderField(): TemplateResult | undefined {
    if (!this.definition) return
    const icon = resolveIcon(this.value)
    const name = this.iconName
    const text = name ? readable(name) : this.definition.placeholder || translate("formsey.icon.choose")
    const textId = this.elementId + "-text"
    const popupId = this.elementId + "-popup"
    return html`<button type="button" class=${classMap({ left: true, trigger: true, empty: !icon })} id=${this.controlId} aria-haspopup="dialog" aria-expanded=${this.open ? "true" : "false"} aria-controls=${ifDefined(this.open ? popupId : undefined)} aria-labelledby=${ifDefined(this.labelledBy && `${this.labelledBy} ${textId}`)} aria-label=${ifDefined(this.accessibleName && `${this.accessibleName}: ${text}`)} aria-describedby=${ifDefined(this.describedBy)} ?disabled=${this.locked} ?autofocus=${this.definition.autofocus} @click=${this.toggle} @keydown=${this.triggerKeyDown} @focus=${this.focused} @blur=${this.blurred}>${icon}<span class="text" id=${textId}>${text}</span>${ICON_EXPAND}</button>
    ${this.open ? html`<div class="popup" id=${popupId} popover="manual" role="dialog" aria-label=${translate("formsey.icon.choose")} style=${popupStyle()}>${this.iconLibrary ? this.renderIcons(this.iconLibrary) : this.renderMessage()}</div>` : undefined}`
  }

  /** Shown until the icons have been loaded. */
  private renderMessage(): TemplateResult {
    return this.failed ?
      html`<div class="message" role="alert">${translate("formsey.icon.failed")}<button type="button" @click=${this.load}>${translate("formsey.records.retry")}</button></div>` :
      html`<div class="message" role="status"><span class="spinner"></span>${translate("formsey.records.loading")}</div>`
  }

  private renderIcons(library: IconLibrary): TemplateResult {
    const search = createField({ library: getLibrary("native"), context: this.context, settings: this.settings, definition: { type: "search", placeholder: translate("formsey.search"), ariaLabel: translate("formsey.search"), autocomplete: "off" } as StringFieldDefinition, value: this.query, parentPath: this.path(), inputHandler: this.search, changeHandler: this.search })
    const current = this.currentGroup
    const last = this.top + this.visibleRows + MARGIN
    const rendered = this.rows.slice(Math.max(0, this.top - MARGIN), last)
    const activeVisible = rendered.some(row => this.active >= row.first && this.active < row.first + row.icons.length)
    return html`<div class="bar" @keydown=${this.searchKeyDown}>${search}${this.value && !this.required ? html`<button type="button" class="remove" title=${translate("formsey.icon.remove")} aria-label=${translate("formsey.icon.remove")} @click=${this.clear}>${drawIcon(OUTLINES.trash)}</button>` : undefined}</div>
    <div class="tabs" role="toolbar" aria-label=${translate("formsey.icon.groups")} @keydown=${this.groupKeyDown}>${this.groups.map((group, i) => html`<button type="button" class=${classMap({ active: group == current })} tabindex=${(current ? group == current : i == 0) ? 0 : -1} aria-pressed=${group == current ? "true" : "false"} title=${groupName(group)} aria-label=${groupName(group)} @click=${() => this.showGroup(group)}>${drawOutline(library.get(GROUP_ICONS[group])?.path || "")}</button>`)}</div>
    ${this.icons.length ? html`<div class="icons" role="listbox" tabindex="0" aria-label=${translate("formsey.icon.choose")} aria-activedescendant=${ifDefined(activeVisible ? this.optionId(this.active) : undefined)} @scroll=${this.scrolled} @keydown=${this.gridKeyDown} @click=${this.optionClicked}><div class="all" role="presentation" style="height:${this.rows.length * ROW}px">${rendered.map(row => this.renderRow(row))}</div></div>` :
        html`<div class="message" role="status">${translate("formsey.noResults")}</div>`}`
  }

  private renderRow(row: Row): TemplateResult {
    const top = `top:${this.rows.indexOf(row) * ROW}px`
    return row.group ? html`<div class="row title" role="presentation" style=${top}>${groupName(row.group)}</div>` :
      html`<div class="row" role="presentation" style=${top}>${row.icons.map((icon, i) => {
        const index = row.first + i
        return html`<div role="option" id=${this.optionId(index)} class=${classMap({ active: index == this.active })} aria-selected=${icon.name == this.iconName ? "true" : "false"} aria-setsize=${this.icons.length} aria-posinset=${index + 1} aria-label=${readable(icon.name)} title=${readable(icon.name)} data-index=${index}>${drawOutline(icon.path)}</div>`
      })}</div>`
  }

  private optionId(index: number): string {
    return `${this.elementId}-icon-${index}`
  }

  private get visibleRows(): number {
    return Math.ceil((this.grid?.clientHeight || 280) / ROW) + 1
  }

  /** The group at the top of the visible icons, undefined during a search. */
  private get currentGroup(): string | undefined {
    for (let i = Math.min(this.top, this.rows.length - 1); i >= 0; i--) {
      if (this.rows[i].group) {
        return this.rows[i].group
      }
    }
  }

  protected willUpdate(changedProperties: PropertyValues) {
    super.willUpdate(changedProperties)
    if (this.open && this.iconLibrary && (changedProperties.has("open") || changedProperties.has("iconLibrary") || changedProperties.has("query"))) {
      this.arrange(this.iconLibrary)
    }
  }

  /** Distributes the icons to rows. */
  private arrange(library: IconLibrary) {
    const recent = library.recent()
    this.groups = recent.length ? ["recent", ...library.groups] : library.groups
    this.rows = []
    this.icons = []
    this.active = 0
    this.top = 0
    const add = (icons: Icon[], group?: string) => {
      if (icons.length && group) {
        this.rows.push({ group, first: this.icons.length, icons: [] })
      }
      for (let i = 0; i < icons.length; i += COLUMNS) {
        this.rows.push({ first: this.icons.length + i, icons: icons.slice(i, i + COLUMNS) })
      }
      this.icons.push(...icons)
    }
    if (this.query) {
      add(library.search(this.query, groupName))
    } else {
      add(recent, "recent")
      library.groups.forEach(group => add(library.icons.filter(icon => icon.group == group), group))
    }
  }

  protected updated(changedProperties: PropertyValues) {
    super.updated(changedProperties)
    if (changedProperties.has("query") && this.grid) {
      this.grid.scrollTop = 0
    }
  }

  protected get requiredMessage() {
    return translate("formsey.requiredSelection")
  }

  protected focusControl(): boolean {
    this.trigger?.focus()
    return !!this.trigger && !this.locked
  }

  private toggle(e: Event) {
    e.stopPropagation()
    if (this.open) {
      this.close(true)
    } else {
      this.query = ""
      this.open = true
      this.load()
    }
  }

  private load = async () => {
    this.failed = false
    try {
      this.iconLibrary = await IconLibrary.get()
    } catch (e) {
      console.error("The icons could not be loaded", e)
      this.failed = true
    }
    await this.updateComplete
    if (this.open && this.iconLibrary) {
      // On a phone the keyboard would cover the icons
      matchMedia("(pointer: coarse)").matches ? this.grid?.focus() : this.focusSearch()
    }
  }

  private close(restoreFocus: boolean) {
    this.open = false
    if (restoreFocus) {
      this.trigger?.focus()
    }
  }

  private focusSearch() {
    this.nestedFields()[0]?.focusField()
  }

  private search = (e: FieldInputEvent<string>) => {
    e.stopPropagation()
    this.query = (e.detail.value || "").trim()
  }

  private pick(icon: Icon | undefined) {
    if (icon) {
      this.iconLibrary?.remember(icon, MAX_RECENT)
      this.close(true)
      this.commit({ name: icon.name, path: icon.path })
    }
  }

  private clear() {
    this.close(true)
    this.commit(undefined)
  }

  private optionClicked(e: MouseEvent) {
    const index = (e.target as Element).closest<HTMLElement>("[data-index]")?.dataset.index
    if (index !== undefined) {
      this.pick(this.icons[+index])
    }
  }

  private scrolled(e: Event) {
    // Rounded, because browsers scroll to fractions of pixels
    this.top = Math.floor(((e.target as HTMLElement).scrollTop + 1) / ROW)
  }

  private async showGroup(group: string) {
    if (this.query) {
      this.query = ""
      await this.updateComplete
    }
    const row = this.rows.findIndex(row => row.group == group)
    this.active = this.rows[row].first
    this.grid!.scrollTop = row * ROW
  }

  private triggerKeyDown(e: KeyboardEvent) {
    if (!this.open && (e.key == "ArrowDown" || e.key == "ArrowUp")) {
      e.preventDefault()
      this.toggle(e)
    }
  }

  private groupKeyDown(e: KeyboardEvent) {
    moveFocus(e, Array.from(this.renderRoot.querySelectorAll<HTMLElement>(".tabs>button")))
  }

  private searchKeyDown(e: KeyboardEvent) {
    if (!(e.target instanceof HTMLInputElement) || e.isComposing) {
      return
    }
    if (e.key == "ArrowDown") {
      e.preventDefault()
      this.grid?.focus()
    } else if (e.key == "Enter") {
      // Must not submit the form
      e.preventDefault()
      e.stopPropagation()
      if (this.query) {
        this.pick(this.icons[this.active])
      }
    }
  }

  private gridKeyDown(e: KeyboardEvent) {
    if (e.ctrlKey || e.altKey || e.metaKey) {
      return
    }
    const steps: { [key: string]: () => number } = {
      ArrowLeft: () => this.active - 1,
      ArrowRight: () => this.active + 1,
      ArrowUp: () => this.moveRows(-1),
      ArrowDown: () => this.moveRows(1),
      PageUp: () => this.moveRows(2 - this.visibleRows),
      PageDown: () => this.moveRows(this.visibleRows - 2),
      Home: () => 0,
      End: () => this.icons.length - 1
    }
    if (e.key == "Enter" || e.key == " ") {
      e.preventDefault()
      e.stopPropagation()
      this.pick(this.icons[this.active])
    } else if (steps[e.key]) {
      e.preventDefault()
      e.stopPropagation()
      const next = steps[e.key]()
      next < 0 && e.key == "ArrowUp" ? this.focusSearch() : this.activate(Math.max(0, Math.min(this.icons.length - 1, next)))
    } else if (e.key.length == 1) {
      // The typed character ends up in the search field
      this.focusSearch()
    }
  }

  /** The icon some rows above or below the active one, -1 above the first row. */
  private moveRows(count: number): number {
    const rows = this.rows.filter(row => row.icons.length)
    const from = rows.findIndex(row => this.active < row.first + row.icons.length)
    if (count == -1 && from == 0) {
      return -1
    }
    const to = rows[Math.max(0, Math.min(rows.length - 1, from + count))]
    return to.first + Math.min(this.active - rows[from].first, to.icons.length - 1)
  }

  /** Marks an icon and scrolls to it. */
  private activate(index: number) {
    this.active = index
    const grid = this.grid!
    const row = this.rows.findIndex(row => index >= row.first && index < row.first + row.icons.length)
    // The title of the group stays visible
    const from = (row > 0 && this.rows[row - 1].group ? row - 1 : row) * ROW
    if (from < grid.scrollTop) {
      grid.scrollTop = from
    } else if ((row + 1) * ROW > grid.scrollTop + grid.clientHeight) {
      grid.scrollTop = (row + 1) * ROW - grid.clientHeight
    }
  }
}

getLibrary("native").registerField("icon", "formsey-icon", "@formsey/fields-icon/IconField")
