import { createField, customField, FieldChangeEvent, FieldInputEvent, FormDefinition, getIcon, getLibrary, LabeledField, LayoutController, relativePath, RepeatingFieldDefinition, splitPath, translate } from '@formsey/core';
import { html } from "lit";
import { state } from "lit/decorators.js";
import { ifDefined } from 'lit/directives/if-defined.js';
import { repeat } from 'lit/directives/repeat.js';
import { boxStyles, followHeight, transition } from './helpers';

type Entry = { [key: string]: any }

/** An entry that is being dragged. All positions are relative to the list. */
interface Drag {
  index: number
  /** The position it gets when it is dropped. */
  target: number
  /** Position of the pointer at the beginning. */
  start: number
  entries: { element: HTMLElement, top: number, height: number }[]
}

/** The pointer has to move that far before a click on the handle becomes a drag. */
const DRAG_THRESHOLD = 3

const ICON_HANDLE = html`<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M5 2h2v2H5zM9 2h2v2H9zM5 7h2v2H5zM9 7h2v2H9zM5 12h2v2H5zM9 12h2v2H9z"></path></svg>`

/**
 * `<formsey-repeating-section>`, field type `repeatingSection`: A nested form
 * that can be added and removed repeatedly. The value is an array with one
 * entry per repetition. Their order can be changed by drag and drop or with the
 * arrow keys, unless `sortable` is `false`.
 */
@customField("formsey-repeating-section")
export class RepeatingSectionField extends LabeledField<RepeatingFieldDefinition, Entry[]> {
  static container = true
  static group = true

  /** Index of the entry that is being dragged. */
  @state()
  private dragged: number | undefined
  private drag: Drag | undefined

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
      const { min = 0, max = Infinity, fields, layout, sortable = max > 1 } = this.definition
      const entries = this.entries
      this.keys.length = Math.min(this.keys.length, entries.length)
      while (this.keys.length < entries.length) {
        this.keys.push(this.nextKey++)
      }
      return html`<div role="group" aria-labelledby=${ifDefined(this.labelledBy)} aria-label=${ifDefined(this.accessibleName)} aria-describedby=${ifDefined(this.describedBy)}>${repeat(entries, (entry, i) => this.keys[i], (entry, i) => html`<div class="form ${sortable ? "fs-sortable" : ""}" role="group" aria-label=${translate("formsey.repeating.entry", { number: i + 1 })} ?dragged=${this.dragged === i}>
        ${entries.length > min ? html`<div class="fs-remove-wrapper"><button type="button" class="fs-remove" aria-label=${translate("formsey.repeating.remove", { number: i + 1 })} @click=${(e: Event) => this.removeEntry(e, i)}>${getIcon('Minus')}</button></div>` : undefined}
        ${sortable && entries.length > 1 ? html`<button type="button" class="fs-move" draggable="true" aria-label=${translate("formsey.repeating.move", { number: i + 1 })} @click=${(e: Event) => e.stopPropagation()} @keydown=${(e: KeyboardEvent) => this.moveKey(e, i)} @dragstart=${this.nativeDrag} @pointerdown=${(e: PointerEvent) => this.dragStart(e, i)} @pointermove=${this.dragMove} @pointerup=${() => this.dragEnd()} @pointercancel=${() => this.dragEnd(false)}>${ICON_HANDLE}</button>` : undefined}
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
    const top = this.entryElements[index].getBoundingClientRect().top
    const bottom = this.entryElements[index].getBoundingClientRect().bottom
    this.keys.splice(index, 1)
    // The entries behind it get other paths
    this.dropErrors(this.path())
    this.commit(this.entries.filter((entry, i) => i != index))
    await this.updateComplete
    const buttons = this.renderRoot.querySelectorAll<HTMLElement>(":scope>section>.lfw>div>.form>.fs-remove-wrapper>button");
    (buttons[Math.min(index, buttons.length - 1)] || this.renderRoot.querySelector<HTMLElement>(":scope>section>.lfw>.fs-add"))?.focus()
    // The entries below close the gap
    const next = this.entryElements[index]
    if (next) {
      transition(next, [{ paddingTop: `calc(${getComputedStyle(next).paddingTop} + ${bottom - top}px)` }, {}])
    } else if (this.list) {
      transition(this.list, [{ paddingBottom: `${bottom - top}px` }, {}])
    }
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
      await this.slide(() => this.move(index, index + step))
      handle.focus()
    } else if (e.key == "Escape" && this.drag) {
      e.preventDefault()
      e.stopPropagation()
      this.dragEnd(false)
    }
  }

  /** The entries slide from where they are to their positions after the change. */
  private async slide(change: () => void) {
    const before = this.entryElements.map(element => [element, element.getBoundingClientRect().top] as const)
    change()
    await this.updateComplete
    for (const [element, top] of before) {
      const distance = element.isConnected ? top - element.getBoundingClientRect().top : 0
      if (distance) {
        transition(element, [{ transform: `translateY(${distance}px)` }, { transform: "none" }])
      }
    }
  }

  /** Neither the handle nor an element around the section is dragged by the browser. */
  private nativeDrag(e: DragEvent) {
    e.preventDefault()
    e.stopPropagation()
  }

  private dragStart(e: PointerEvent, index: number) {
    const list = this.list
    if (e.button != 0 || this.drag || !list) return
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    // The positions are wrong while the entries still move after the last change
    for (const element of [list, ...this.entryElements]) {
      element.getAnimations().forEach(animation => animation.finish())
    }
    const { top } = list.getBoundingClientRect()
    const entries = this.entryElements.map(element => {
      const box = element.getBoundingClientRect()
      return { element, top: box.top - top, height: box.height }
    })
    this.drag = { index, target: index, start: e.clientY - top, entries }
  }

  /** The entry follows the pointer within the list, the others make room for it. */
  private dragMove(e: PointerEvent) {
    const { drag, list } = this
    if (!drag || !list) return
    const { index, entries, start } = drag
    const { top, height, element } = entries[index]
    const distance = e.clientY - list.getBoundingClientRect().top - start
    if (this.dragged === undefined) {
      if (Math.abs(distance) < DRAG_THRESHOLD) return
      this.dragged = index
      list.toggleAttribute("sorting", true)
    }
    const last = entries[entries.length - 1]
    const offset = Math.min(Math.max(distance, entries[0].top - top), last.top + last.height - top - height)
    // Compared with the original positions, so that entries of different heights don't jump back and forth
    const passed = (entry: typeof last, i: number) => {
      const center = entry.top + entry.height / 2
      return i > index ? top + offset + height > center : i < index && top + offset < center
    }
    const count = entries.filter(passed).length
    drag.target = offset < 0 ? index - count : index + count
    entries.forEach((entry, i) => {
      const shift = i == index ? offset : passed(entry, i) ? (i > index ? -height : height) : 0
      entry.element.style.transform = shift ? `translateY(${shift}px)` : ""
    })
    if (height < innerHeight / 2) {
      element.scrollIntoView({ block: "nearest" })
    }
  }

  private dragEnd(accept = true) {
    const { drag } = this
    if (!drag) return
    this.drag = undefined
    this.dragged = undefined
    this.slide(() => {
      this.list?.toggleAttribute("sorting", false)
      drag.entries.forEach(({ element }) => element.style.transform = "")
      // The entries may have been changed by someone else meanwhile
      if (accept && drag.entries.length == this.entries.length) {
        this.move(drag.index, drag.target)
      }
    })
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
