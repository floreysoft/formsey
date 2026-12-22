import { createField, customField, FieldChangeEvent, FieldInputEvent, FormDefinition, getIcon, getLibrary, LabeledField, LayoutController, relativePath, RepeatingFieldDefinition, splitPath, translate } from '@formsey/core';
import { html } from "lit";
import { state } from "lit/decorators.js";
import { ifDefined } from 'lit/directives/if-defined.js';
import { repeat } from 'lit/directives/repeat.js';
import { boxStyles } from './helpers';

type Entry = { [key: string]: any }

const ICON_HANDLE = html`<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M5 2h2v2H5zM9 2h2v2H9zM5 7h2v2H5zM9 7h2v2H9zM5 12h2v2H5zM9 12h2v2H9z"></path></svg>`

/**
 * `<formsey-repeating-section>`, field type `repeatingSection`: A nested form
 * that can be added and removed repeatedly. The value is an array with one
 * entry per repetition. `sortable` allows to change the order by drag and drop
 * or with the arrow keys.
 */
@customField("formsey-repeating-section")
export class RepeatingSectionField extends LabeledField<RepeatingFieldDefinition, Entry[]> {
  static container = true
  static group = true

  /** Index of the entry that is being dragged. */
  @state()
  private dragged: number | undefined

  /** Identifies the entries, so that they keep their state when others are removed or moved. */
  private keys: number[] = []
  private nextKey = 0
  protected layoutController: LayoutController = new LayoutController(this)

  constructor() {
    super()
    this.addController(this.layoutController)
  }

  /** The entries including empty ones to reach the minimum. */
  private get entries(): Entry[] {
    const entries = Array.isArray(this.value) ? [...this.value] : []
    while (entries.length < (this.definition?.min || 0)) {
      entries.push({})
    }
    return entries
  }

  protected render() {
    if (!this.definition) return
    const { inner, outer, background, elevation } = boxStyles(this.layoutController)
    return html`<section style="${inner};${outer};${background}">${super.render()}<div class="fbg" style=${elevation}></div></section>`;
  }

  renderField() {
    if (this.definition) {
      const { min = 0, max = Infinity, fields, layout, sortable } = this.definition
      const entries = this.entries
      this.keys.length = Math.min(this.keys.length, entries.length)
      while (this.keys.length < entries.length) {
        this.keys.push(this.nextKey++)
      }
      return html`<div role="group" aria-labelledby=${ifDefined(this.labelledBy)} aria-label=${ifDefined(this.accessibleName)} aria-describedby=${ifDefined(this.describedBy)}>${repeat(entries, (entry, i) => this.keys[i], (entry, i) => html`<div class="form" role="group" aria-label=${translate("formsey.repeating.entry", { number: i + 1 })} ?dragged=${this.dragged === i} @dragover=${(e: DragEvent) => this.dragOver(e, i)} @drop=${this.drop}>
        ${entries.length > min ? html`<div class="fs-remove-wrapper"><button type="button" class="fs-remove" aria-label=${translate("formsey.repeating.remove", { number: i + 1 })} @click=${(e: Event) => this.removeEntry(e, i)}>${getIcon('Minus')}</button></div>` : undefined}
        ${sortable && entries.length > 1 ? html`<button type="button" class="fs-move" draggable="true" aria-label=${translate("formsey.repeating.move", { number: i + 1 })} @click=${(e: Event) => e.stopPropagation()} @keydown=${(e: KeyboardEvent) => this.moveKey(e, i)} @dragstart=${(e: DragEvent) => this.dragStart(e, i)} @dragend=${() => this.dragged = undefined}>${ICON_HANDLE}</button>` : undefined}
        ${createField({ library: this.library, context: this.context, settings: this.settings, definition: { type: "form", fields, layout, deferLayout: true } as FormDefinition, value: entry, parentPath: `${this.path()}[${i}]`, errors: this.errors, changeHandler: this.nestedChanged, inputHandler: this.nestedChanged, clickHandler: this.clicked, invalidHandler: this.invalid })}</div>`)}</div>
        ${entries.length < max ? html`<button type="button" class="fs-add" aria-label=${translate("formsey.repeating.add")} @click=${this.addEntry}>${getIcon('Plus')}</button>` : undefined}`;
    }
  }

  protected async addEntry(e: Event) {
    e.stopPropagation()
    this.commit([...this.entries, {}])
    await this.updateComplete
    const fields = this.nestedFields()
    const added = fields[fields.length - 1]
    added?.focusField(added.path())
  }

  protected async removeEntry(e: Event, index: number) {
    e.stopPropagation()
    this.keys.splice(index, 1)
    // The entries behind it get other paths
    this.dropErrors(this.path())
    this.commit(this.entries.filter((entry, i) => i != index))
    await this.updateComplete
    const buttons = this.renderRoot.querySelectorAll<HTMLElement>(":scope>section>.lfw>div>.form>.fs-remove-wrapper>button");
    (buttons[Math.min(index, buttons.length - 1)] || this.renderRoot.querySelector<HTMLElement>(":scope>section>.lfw>.fs-add"))?.focus()
  }

  /** Moves an entry to another position. */
  public move(from: number, to: number) {
    const entries = this.entries
    if (from != to && entries[from] && entries[to]) {
      entries.splice(to, 0, ...entries.splice(from, 1))
      this.keys.splice(to, 0, ...this.keys.splice(from, 1))
      this.dropErrors(this.path())
      this.commit(entries)
    }
  }

  private async moveKey(e: KeyboardEvent, index: number) {
    const step = e.key == "ArrowUp" ? -1 : e.key == "ArrowDown" ? 1 : 0
    if (step != 0) {
      e.preventDefault()
      e.stopPropagation()
      const handle = e.currentTarget as HTMLElement
      this.move(index, index + step)
      await this.updateComplete
      handle.focus()
    }
  }

  private dragStart(e: DragEvent, index: number) {
    e.stopPropagation()
    this.dragged = index
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = "move"
      // Firefox does not start to drag without data
      e.dataTransfer.setData("text/plain", "")
      e.dataTransfer.setDragImage((<HTMLElement>e.currentTarget).parentElement!, 0, 0)
    }
  }

  private dragOver(e: DragEvent, index: number) {
    if (this.dragged !== undefined) {
      e.preventDefault()
      e.stopPropagation()
      if (this.dragged != index) {
        const from = this.dragged
        this.dragged = index
        this.move(from, index)
      }
    }
  }

  private drop(e: DragEvent) {
    if (this.dragged !== undefined) {
      e.preventDefault()
      e.stopPropagation()
      this.dragged = undefined
    }
  }

  protected nestedChanged(e: FieldChangeEvent<any> | FieldInputEvent<any>) {
    if (!e.detail?.name) {
      return
    }
    e.stopPropagation()
    const [index, key] = splitPath(relativePath(this.path(), e.detail.name))
    const entries = this.entries
    entries[+index] = { ...entries[+index], [key]: e.detail.value }
    this.value = entries
    this.dispatchEvent(e.type == "input" ? new FieldInputEvent(e.detail.name, this.value) : new FieldChangeEvent(e.detail.name, this.value));
  }
}

getLibrary("native").registerField("repeatingSection", "formsey-repeating-section", "@formsey/fields-native/RepeatingSectionField", {
  nestedFields: (definition: FormDefinition) => definition.fields,
  renderer: "repeatingSectionRenderer"
})
