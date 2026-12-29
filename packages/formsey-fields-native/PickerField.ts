import { createField, customField, DataSource, DialogSectionFieldDefinition, FieldChangeEvent, FieldClickEvent, FieldDefinition, FieldInputEvent, getIcon, getLibrary, getPath, InvalidErrors, joinPath, LabeledField, PickerFieldDefinition, Records, ResponsiveLayout, TableFieldDefinition, TableRecord, translate, TreeFieldDefinition, TreeItem } from '@formsey/core';
import { html, PropertyValues, TemplateResult } from "lit";
import { classMap } from 'lit/directives/class-map.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { repeat } from 'lit/directives/repeat.js';
import './DialogSectionField';
import type { DialogSectionField } from './DialogSectionField';
import { cssSize } from './helpers';
import { PageLoader } from './PageLoader';
import { recordIcon, selectionFits, tableLayout } from './records';
import './TableField';
import type { TableField } from './TableField';
import './TreeField';
import type { TreeField } from './TreeField';

type Key = string | number

/** What is selected in the open dialog. */
interface Draft {
  folder?: string
  records?: Records
}

/** The buttons every dialog has. */
const ACCEPT = "accept"
const CANCEL = "cancel"

/** The dialog and its fields are not part of the value, but need a path of their own. */
const DIALOG = "dialog"

/** The folders are next to the records if there is enough room, otherwise above them. */
const DIALOG_LAYOUT = {
  xs: { formatter: "columns", columns: [1], gaps: "narrow", padding: "wide" },
  m: { formatter: "columns", columns: [1, 2], gaps: "wide", padding: "wide", resizable: true }
} as ResponsiveLayout

/**
 * `<formsey-picker>`, field type `picker`: Shows the picked record with its
 * icon and name, and a dialog to pick another one from a table, optionally with
 * a tree of folders next to it.
 *
 * The value is the key of the record, with `multiselect` a list of keys. The
 * names of keys that are not known yet are requested from the data source with
 * `keys`.
 */
@customField("formsey-picker")
export class PickerField extends LabeledField<PickerFieldDefinition, Key | Key[]> {
  static group = true
  static multiline = true

  private draft: Draft = {}
  /** The errors of the fields in the dialog, those of the form do not concern them. */
  private dialogErrors = new InvalidErrors()

  /** All records that have been picked or requested. */
  private known = new Map<Key, TableRecord>()
  private loader = new PageLoader(this)
  /** Identifies what the known records belong to. */
  private origin: { source: string | DataSource | undefined, parameters: string } | undefined
  /** The keys that have been requested from the source. */
  private requested = new Set<Key>()

  // The definitions stay the same as long as nothing changes, otherwise the tree and the table would start over
  private tree: TreeFieldDefinition | undefined
  private table: TableFieldDefinition | undefined

  /** The picked records, as far as they are known. */
  public get selectedItems(): TableRecord[] {
    return this.keys.flatMap(key => this.recordOf(key) ?? [])
  }

  private get keys(): Key[] {
    return this.isEmpty() ? [] : Array.isArray(this.value) ? this.value : [this.value!]
  }

  private get dialog(): DialogSectionField | null {
    return this.renderRoot.querySelector<DialogSectionField>("formsey-dialog-section")
  }

  private get recordsField(): TableField | undefined {
    return this.dialog?.findField(`${this.path()}.${DIALOG}.records`) as TableField | undefined
  }

  private get folderField(): TreeField | undefined {
    return this.dialog?.findField(`${this.path()}.${DIALOG}.folder`) as TreeField | undefined
  }

  protected get requiredMessage(): string {
    return translate("formsey.requiredSelection")
  }

  /** Opens the dialog. */
  public async open() {
    if (this.locked || !this.dialog || this.dialog.visible) {
      return
    }
    const { items, preselect } = this.definition!.folders || {}
    this.draft = { folder: preselect === false ? undefined : firstFolder(items)?.id, records: { selections: this.keys } }
    this.requestUpdate()
    await this.updateComplete
    await this.dialog?.open()
  }

  /** Closes the dialog without a change. */
  public async close() {
    await this.dialog?.close()
  }

  /** Loads the records in the dialog again, e.g. after a new one has been created. */
  public reload() {
    this.recordsField?.reload()
  }

  /** Picks records, e.g. one that has just been created, and closes the dialog. */
  public pick(...records: TableRecord[]) {
    if (this.locked) {
      return
    }
    records.forEach(record => this.known.set(this.keyOf(record), record))
    this.choose(records.map(record => this.keyOf(record)))
    this.close()
  }

  private choose(keys: Key[]) {
    if (JSON.stringify(keys) !== JSON.stringify(this.keys)) {
      this.commit(this.definition!.multiselect ? keys : keys[0])
    }
  }

  private keyOf(record: TableRecord): Key {
    return getPath(record, this.definition?.key || "id")
  }

  private recordOf(key: Key): TableRecord | undefined {
    return this.definition?.items?.find(item => this.keyOf(item) === key) ?? this.known.get(key)
  }

  connectedCallback() {
    super.connectedCallback()
    if (this.hasUpdated && this.loader.loading) {
      // Has been interrupted when the field was removed
      this.requested.clear()
      this.requestUpdate()
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    this.loader.stop()
  }

  protected willUpdate(changedProperties: PropertyValues) {
    super.willUpdate(changedProperties)
    if (!this.definition) {
      return
    }
    const { source, parameters } = this.definition
    const origin = { source, parameters: JSON.stringify(parameters ?? {}) }
    const previous = this.origin
    if (!previous || previous.source !== origin.source || previous.parameters !== origin.parameters) {
      this.origin = origin
      this.known.clear()
      this.requested.clear()
      this.loader.reset()
      if (previous && !this.isEmpty() && !changedProperties.has("value")) {
        // The user must not go on with a record that does not exist anymore
        this.updateComplete.then(() => this.commit(undefined))
      }
    }
    if (changedProperties.has("definition")) {
      this.tree = undefined
      this.table = undefined
    }
    this.requestNames()
  }

  /** Asks the source for the records of keys that have been stored before. */
  private requestNames() {
    const { source, parameters } = this.definition!
    const keys = this.keys.filter(key => !this.recordOf(key))
    if (!source || !this.isConnected || keys.every(key => this.requested.has(key))) {
      return
    }
    keys.forEach(key => this.requested.add(key))
    this.loader.replacing = true
    this.loader.load(source, { keys, parameters, length: keys.length }, items => {
      items.forEach(item => this.known.set(this.keyOf(item), item))
      return items.length
    })
  }

  renderField(): TemplateResult | undefined {
    if (!this.definition) {
      return
    }
    const { multiselect, placeholder } = this.definition
    const { keys, locked } = this
    const text = placeholder || translate("formsey.picker.choose")
    const single = multiselect ? undefined : keys[0]
    const textId = this.elementId + "-text"
    const nameId = this.elementId + "-name"
    return html`<div class=${classMap({ input: true, picked: true, readonly: locked && !this.disabled })}>
        ${multiselect ? repeat(keys, key => key, key => html`<div class="item">${this.renderRecord(key)}${this.renderRemove(key)}</div>`) : undefined}
        <div class="item">
          <button type="button" class="choose" id=${this.controlId} aria-haspopup="dialog" aria-labelledby="${this.labelledBy ?? nameId} ${textId}" aria-describedby=${ifDefined(this.describedBy)} ?disabled=${locked} @click=${this.chooseClicked} @focus=${this.focused} @blur=${this.blurred}>
            <span class="content" id=${textId}>${single === undefined ? html`<span class="prompt">${text}</span>` : this.renderRecord(single)}</span>${locked ? undefined : getIcon("Search")}
          </button>${single === undefined ? undefined : this.renderRemove(single)}
        </div>
        ${this.labelledBy ? undefined : html`<span id=${nameId} hidden>${this.accessibleName}</span>`}
      </div>
      ${createField({ library: this.library, context: this.context, settings: this.settings, definition: this.dialogDefinition, value: this.draft, parentPath: this.path(), errors: this.dialogErrors, changeHandler: this.draftChanged, inputHandler: this.draftChanged, clickHandler: this.dialogClicked, invalidHandler: stop })}`
  }

  /** The icon and the name of a record. The key stands for records the source does not know. */
  private renderRecord(key: Key): TemplateResult {
    const record = this.recordOf(key)
    if (!record && this.loader.loading) {
      return html`<span class="spinner"></span><span class="name">${translate("formsey.records.loading")}</span>`
    }
    const icon = record && getPath(record, this.nameColumn.icon ?? "icon")
    return html`${icon ? html`<span class="icon">${recordIcon(icon)}</span>` : undefined}<span class="name">${this.nameOf(key)}</span>`
  }

  private renderRemove(key: Key): TemplateResult | undefined {
    if (this.locked) {
      return
    }
    const label = translate("formsey.picker.remove", { name: this.nameOf(key) })
    return html`<button type="button" class="remove" aria-label=${label} title=${label} @click=${(e: Event) => this.removeKey(e, key)}>${getIcon("Cancel")}</button>`
  }

  private nameOf(key: Key): string {
    const record = this.recordOf(key)
    return String(record && getPath(record, this.nameColumn.field) || key)
  }

  /** The first column has the name and the icon. */
  private get nameColumn() {
    const { layout, fields } = this.definition!
    return tableLayout(layout?.xs, fields || []).columns.find(column => column.visible) || { field: "label", icon: undefined }
  }

  private get dialogDefinition(): DialogSectionFieldDefinition {
    const { title, label, folders, multiselect, actions = [], width, dialogLayout } = this.definition!
    const { selections } = this.draft.records || {}
    const count = selections?.length || 0, nothing = count == 0
    const extra = actions.map(({ selection, ...action }) => ({ ...action, type: "button", closes: false, disabled: action.disabled || !selectionFits(selection, count) }))
    return {
      type: "dialogSection",
      name: DIALOG,
      header: title || (typeof label == "string" ? label : undefined) || translate("formsey.picker.choose"),
      width: width || (folders ? "min(56em, 96vw)" : "min(40em, 96vw)"),
      focus: folders ? "folder" : "records",
      fields: [...folders ? [this.treeDefinition] : [], this.tableDefinition],
      layout: folders ? dialogLayout || DIALOG_LAYOUT : { xs: DIALOG_LAYOUT.xs },
      // Nothing can be picked without a selection, but several records can be deselected
      actions: [...extra, { type: "button", name: CANCEL, text: translate("formsey.cancel") }, { type: "button", name: ACCEPT, text: translate("formsey.picker.accept"), theme: "primary", disabled: nothing && !(multiselect && this.keys.length > 0) }]
    } as DialogSectionFieldDefinition
  }

  private get height(): string {
    return cssSize(this.definition?.height || "var(--formsey-picker-height)")
  }

  private get treeDefinition(): FieldDefinition {
    return this.tree ??= { ariaLabel: translate("formsey.picker.folders"), height: this.height, ...this.definition!.folders, type: "tree", name: "folder" } as TreeFieldDefinition
  }

  private get tableDefinition(): FieldDefinition {
    const { source, items, parameters, key, fields, layout, multiselect, search, group, pageLength, emptyText, folders, label, title } = this.definition!
    const { folder } = this.draft
    if (!this.table || this.table.parameters?.folder !== (folders ? folder : parameters?.folder)) {
      this.table = {
        type: "table", mode: "readonly", name: "records", ariaLabel: title || (typeof label == "string" ? label : undefined) || translate("formsey.picker.choose"),
        source, items, key, fields, layout, multiselect, search, group, pageLength, emptyText, height: this.height,
        selectable: true, preselect: !multiselect,
        parameters: folders ? { ...parameters, folder } : parameters
      } as TableFieldDefinition
    }
    return this.table
  }

  private chooseClicked(e: Event) {
    e.stopPropagation()
    this.open()
  }

  private async removeKey(e: Event, key: Key) {
    e.stopPropagation()
    this.choose(this.keys.filter(other => other !== key))
    await this.updateComplete
    this.focusControl()
  }

  /** The button that opens the dialog, not those that remove a record. */
  protected focusControl(): boolean {
    const button = this.renderRoot.querySelector<HTMLElement>(".choose")
    button?.focus()
    return !!button
  }

  private draftChanged(e: FieldChangeEvent<Draft> | FieldInputEvent<Draft>) {
    e.stopPropagation()
    const draft: Draft = { ...e.detail.value }
    if (draft.folder !== this.draft.folder) {
      // Several records can be picked from several folders. A new value also tells the table to keep it
      draft.records = this.definition?.multiselect ? { ...draft.records } : {}
    }
    this.draft = draft
    this.requestUpdate()
  }

  private dialogClicked(e: FieldClickEvent) {
    e.stopPropagation()
    const path = joinPath(this.path(), DIALOG)
    const action = e.detail.name?.slice(path.length + 1)
    const items = this.recordsField?.selectedItems || []
    if (action == "records.accept") {
      this.pick(e.detail.value)
    } else if (action == ACCEPT) {
      items.forEach(item => this.known.set(this.keyOf(item), item))
      this.choose(this.draft.records?.selections || [])
    } else if (this.definition?.actions?.some(({ name }) => name === action)) {
      this.dispatchEvent(new FieldClickEvent(joinPath(this.path(), action), { folder: this.folderField?.selectedItem, items }, undefined, undefined, e))
    }
  }
}

function stop(e: Event) {
  e.stopPropagation()
}

/** The first folder that can be selected. */
function firstFolder(items: TreeItem[] = []): TreeItem | undefined {
  for (const item of items) {
    const found = item.selectable === false ? firstFolder(item.children) : item
    if (found) {
      return found
    }
  }
}

getLibrary("native").registerField("picker", "formsey-picker", "@formsey/fields-native/PickerField")
