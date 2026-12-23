import { html, ReactiveControllerHost, TemplateResult } from "lit";
import { transition } from './helpers';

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
 * Lets the user change the order of entries below each other with a handle, by
 * drag and drop or with the arrow keys. The dragged entry follows the pointer
 * while the others make room.
 *
 * The host sets the attribute `dragged` on the entry with the index
 * {@link Sorter.dragged}. The list has the attribute `sorting` meanwhile.
 */
export class Sorter {
  /** Index of the entry that is being dragged. */
  dragged: number | undefined
  private drag: Drag | undefined

  /**
   * @param list - contains the entries
   * @param entries - the elements that can be moved
   * @param move - changes the position of an entry. The elements have to keep their entry
   */
  constructor(
    private readonly host: ReactiveControllerHost,
    private readonly list: () => HTMLElement | null,
    private readonly entries: () => HTMLElement[],
    private readonly move: (from: number, to: number) => void
  ) { }

  handle(index: number, label: string): TemplateResult {
    return html`<button type="button" class="fs-move" draggable="true" aria-label=${label} @click=${(e: Event) => e.stopPropagation()} @keydown=${(e: KeyboardEvent) => this.moveKey(e, index)} @dragstart=${this.nativeDrag} @pointerdown=${(e: PointerEvent) => this.dragStart(e, index)} @pointermove=${(e: PointerEvent) => this.dragMove(e)} @pointerup=${() => this.dragEnd()} @pointercancel=${() => this.dragEnd(false)}>${ICON_HANDLE}</button>`
  }

  private async moveKey(e: KeyboardEvent, index: number) {
    const step = e.key == "ArrowUp" ? -1 : e.key == "ArrowDown" ? 1 : 0
    if (step != 0) {
      e.preventDefault()
      e.stopPropagation()
      const handle = e.currentTarget as HTMLElement
      if (this.entries()[index + step]) {
        await this.slide(() => this.move(index, index + step))
      }
      handle.focus()
    } else if (e.key == "Escape" && this.drag) {
      e.preventDefault()
      e.stopPropagation()
      this.dragEnd(false)
    }
  }

  /** The entries slide from where they are to their positions after the change. */
  private async slide(change: () => void) {
    const before = this.entries().map(element => [element, element.getBoundingClientRect().top] as const)
    change()
    await this.host.updateComplete
    for (const [element, top] of before) {
      const distance = element.isConnected ? top - element.getBoundingClientRect().top : 0
      if (distance) {
        transition(element, [{ transform: `translateY(${distance}px)` }, { transform: "none" }])
      }
    }
  }

  /** Neither the handle nor an element around the list is dragged by the browser. */
  private nativeDrag(e: DragEvent) {
    e.preventDefault()
    e.stopPropagation()
  }

  private dragStart(e: PointerEvent, index: number) {
    const list = this.list()
    if (e.button != 0 || this.drag || !list) return
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    // The positions are wrong while the entries still move after the last change
    for (const element of [list, ...this.entries()]) {
      element.getAnimations().forEach(animation => animation.finish())
    }
    const { top } = list.getBoundingClientRect()
    const entries = this.entries().map(element => {
      const box = element.getBoundingClientRect()
      return { element, top: box.top - top, height: box.height }
    })
    this.drag = { index, target: index, start: e.clientY - top, entries }
  }

  /** The entry follows the pointer within the list, the others make room for it. */
  private dragMove(e: PointerEvent) {
    const { drag } = this, list = this.list()
    if (!drag || !list) return
    const { index, entries, start } = drag
    const { top, height, element } = entries[index]
    const distance = e.clientY - list.getBoundingClientRect().top - start
    if (this.dragged === undefined) {
      if (Math.abs(distance) < DRAG_THRESHOLD) return
      this.dragged = index
      this.host.requestUpdate()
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
    this.host.requestUpdate()
    this.slide(() => {
      this.list()?.toggleAttribute("sorting", false)
      drag.entries.forEach(({ element }) => element.style.transform = "")
      // The entries may have been changed by someone else meanwhile
      if (accept && drag.target != drag.index && drag.entries.length == this.entries().length) {
        this.move(drag.index, drag.target)
      }
    })
  }
}
