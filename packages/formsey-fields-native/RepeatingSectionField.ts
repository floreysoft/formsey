import { createField, customField, FieldChangeEvent, FieldInputEvent, FormDefinition, fromRecords, getIcon, getLibrary, LabeledField, LayoutController, relativePath, RepeatingFieldDefinition, splitPath, toRecords, translate } from '@formsey/core';
import { html } from "lit";
import { ifDefined } from 'lit/directives/if-defined.js';
import { repeat } from 'lit/directives/repeat.js';
import { boxStyles, followHeight, transition } from './helpers';
import { Sorter } from './Sorter';

type Entry = { [key: string]: any }

/**
 * `<formsey-repeating-section>`, field type `repeatingSection`: A nested form
 * that can be added and removed repeatedly. The value is an array with one
 * entry per repetition. Their order can be changed by drag and drop or with the
 * arrow keys, unless `sortable` is `false`. With `plainValues` and a single field
 * the entries are its values instead of objects.
 */
@customField("formsey-repeating-section")
export class RepeatingSectionField extends LabeledField<RepeatingFieldDefinition, any[]> {
  static container = true
  static group = true

  private sorter = new Sorter(this, () => this.list, () => this.entryElements, (from, to) => this.move(from, to))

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
    const entries = Array.isArray(this.value) ? [...toRecords(this.value, this.definition || {})] : []
    while (entries.length < (this.definition?.min || 0)) {
      entries.push({})
    }
    return entries
  }

  private stored(entries: Entry[]): any[] {
    return fromRecords(entries, this.definition || {})
  }

  private get list(): HTMLElement | null {
    return this.renderRoot.querySelector<HTMLElement>(":scope>section>.lfw>[role=group]")
  }

  private get entryElements(): HTMLElement[] {
    return [...this.renderRoot.querySelectorAll<HTMLElement>(":scope>section>.lfw>div>.form")]
  }

  protected render() {
    if (!this.definition) return
    const { inner, outer, background, elevation } = boxStyles(this.layoutController)
    return html`<section style="${inner};${outer};${background}">${super.render()}<div class="fbg" style=${elevation}></div></section>`;
  }

  renderField() {
    if (this.definition) {
      const { min = 0, max = Infinity, fields, layout, separator, addText } = this.definition
      const { locked } = this
      const sortable = !locked && (this.definition.sortable ?? max > 1)
      const entries = this.entries
      this.keys.length = Math.min(this.keys.length, entries.length)
      while (this.keys.length < entries.length) {
        this.keys.push(this.nextKey++)
      }
      return html`<div role="group" aria-labelledby=${ifDefined(this.labelledBy)} aria-label=${ifDefined(this.accessibleName)} aria-describedby=${ifDefined(this.describedBy)}>${repeat(entries, (entry, i) => this.keys[i], (entry, i) => html`<div class="form ${sortable ? "fs-sortable" : ""}" role="group" aria-label=${translate("formsey.repeating.entry", { number: i + 1 })} ?dragged=${this.sorter.dragged === i}>
        ${separator && i > 0 ? html`<div class="fs-separator">${separator}</div>` : undefined}
        ${!locked && entries.length > min ? html`<div class="fs-remove-wrapper"><button type="button" class="fs-remove" aria-label=${translate("formsey.repeating.remove", { number: i + 1 })} @click=${(e: Event) => this.removeEntry(e, i)}>${getIcon('Cancel')}</button></div>` : undefined}
        ${sortable && entries.length > 1 ? this.sorter.handle(i, translate("formsey.repeating.move", { number: i + 1 })) : undefined}
        ${createField({ library: this.library, context: this.context, settings: this.settings, definition: { type: "form", fields, layout, deferLayout: true } as FormDefinition, value: entry, parentPath: `${this.path()}[${i}]`, errors: this.errors, changeHandler: this.nestedChanged, inputHandler: this.nestedChanged, clickHandler: this.clicked, invalidHandler: this.invalid })}</div>`)}</div>
        ${!locked && entries.length < max ? html`<button type="button" class="fs-add" aria-label=${ifDefined(addText ? undefined : translate("formsey.repeating.add"))} @click=${this.addEntry}>${getIcon('Plus')}${addText ? html`<span>${addText}</span>` : undefined}</button>` : undefined}`;
    }
  }

  protected async addEntry(e: Event) {
    e.stopPropagation()
    this.commit(this.stored([...this.entries, {}]))
    await this.updateComplete
    const fields = this.nestedFields()
    const added = fields[fields.length - 1]
    added?.focusField(added.path())
    const element = this.entryElements.at(-1)
    if (element) {
      const clipPath = "inset(0 -1em)"
      const keyframes = () => [{ height: "0px", paddingTop: "0px", paddingBottom: "0px", opacity: 0, clipPath }, { height: `${element.offsetHeight}px`, clipPath }]
      const animation = transition(element, keyframes())
      if (animation) {
        followHeight(animation, keyframes)
      }
      animation?.addEventListener("finish", () => element.contains(document.activeElement) && element.scrollIntoView({ block: "nearest" }))
    }
  }

  protected async removeEntry(e: Event, index: number) {
    e.stopPropagation()
    const { height } = this.entryElements[index].getBoundingClientRect()
    // The fields of the next entry. It loses its separator if it becomes the first one
    const fields = this.entryElements[index + 1]?.lastElementChild
    const position = () => fields ? fields.getBoundingClientRect().top - this.list!.getBoundingClientRect().top : 0
    const before = position()
    this.keys.splice(index, 1)
    // The entries behind it get other paths
    this.dropErrors(this.path())
    this.dropHidden(this.path())
    this.commit(this.stored(this.entries.filter((entry, i) => i != index)))
    await this.updateComplete
    const moved = before - position()
    const buttons = this.renderRoot.querySelectorAll<HTMLElement>(":scope>section>.lfw>div>.form>.fs-remove-wrapper>button");
    (buttons[Math.min(index, buttons.length - 1)] || this.renderRoot.querySelector<HTMLElement>(":scope>section>.lfw>.fs-add"))?.focus()
    // The entries below close the gap
    const next = this.entryElements[index]
    if (next) {
      transition(next, [{ paddingTop: `calc(${getComputedStyle(next).paddingTop} + ${moved}px)` }, {}])
    } else if (this.list) {
      transition(this.list, [{ paddingBottom: `${height}px` }, {}])
    }
  }

  /** Moves an entry to another position. */
  public move(from: number, to: number) {
    const entries = this.entries
    if (from != to && entries[from] && entries[to]) {
      entries.splice(to, 0, ...entries.splice(from, 1))
      this.keys.splice(to, 0, ...this.keys.splice(from, 1))
      this.dropErrors(this.path())
      this.dropHidden(this.path())
      this.commit(this.stored(entries))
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
    this.value = this.stored(entries)
    this.passOn(e, this.value)
  }
}

getLibrary("native").registerField("repeatingSection", "formsey-repeating-section", "@formsey/fields-native/RepeatingSectionField", {
  nestedFields: (definition: FormDefinition) => definition.fields,
  renderer: "repeatingSectionRenderer"
})
