import type { DragDetail } from '@formsey/core';
import { html, ReactiveController, ReactiveControllerHost, TemplateResult } from "lit";
import { followPointer, keepStill } from './Dragging';
import { transition } from './helpers';
import { focusedElement, isCovered, shadowRoots } from './Popup';

/** An entry that is being dragged. All positions are relative to the list. */
interface Drag {
  index: number
  /** The position it gets when it is dropped. */
  target: number
  /** Position of the pointer at the beginning. */
  start: number
  /** The last position of the pointer within the window. */
  y: number
  entries: { element: HTMLElement, top: number, height: number }[]
}

/** More freedom for a {@link Sorter}. Everything is optional. */
export interface SorterOptions<T = any> {
  /**
   * An existing element of the entry with this index that is dragged instead of the button of {@link Sorter.handle}. It may
   * lie in a shadow root. It can still be clicked, and a finger has to be held on it for a moment. It has no keys
   */
  handle?: (index: number) => Element | null | undefined
  /** Whether an entry can be moved to this position. Otherwise it goes to the nearest one that is allowed */
  canMove?: (from: number, to: number) => boolean
  /** Adds something that comes from outside, see {@link Sorter.offer}. `to` is the number of entries before it */
  insert?: (value: T, to: number) => void
  /** Whether something from outside can be added there. Otherwise it goes to the nearest position where it can */
  canInsert?: (value: T, to: number) => boolean
  /** Contains the list and scrolls while the pointer is near its upper or lower edge, or further outside, which is faster */
  scroll?: () => HTMLElement | null
}

/** The pointer has to move that far before a click on the handle becomes a drag. */
const DRAG_THRESHOLD = 3
/** Distance in px from the edge of the scrolled area. Further outside it scrolls faster, up to three times this distance. */
const SCROLL_EDGE = 40

const ICON_HANDLE = html`<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M5 2h2v2H5zM9 2h2v2H9zM5 7h2v2H5zM9 7h2v2H9zM5 12h2v2H5zM9 12h2v2H9z"></path></svg>`

/**
 * Lets the user change the order of entries below each other with a handle, by
 * drag and drop or with the arrow keys. The dragged entry follows the pointer
 * while the others make room.
 *
 * The host sets the attribute `dragged` on the entry with the index
 * {@link Sorter.dragged}. The list has the attribute `sorting` meanwhile. If
 * entries are added or removed while one is dragged or the host is removed, it is
 * not moved. The focus stays where it is.
 */
export class Sorter<T = any> implements ReactiveController {
  /** Index of the entry that is being dragged. */
  dragged: number | undefined
  private drag: Drag | undefined
  /** The list whose handles are watched. */
  private watched: HTMLElement | undefined
  /** Shows where something from outside is added. */
  private marker: HTMLElement | undefined
  /** Removes the listeners that are only needed while something is dragged. */
  private listening: AbortController | undefined
  /** Adapts everything to the last position of the pointer after something has been scrolled. */
  private again: () => void = () => { }
  private frame = 0

  /**
   * @param list - contains the entries
   * @param entries - the elements that can be moved
   * @param move - changes the position of an entry. The elements have to keep their entry
   * @param options - own handles, positions that are not allowed, and entries from outside
   */
  constructor(
    private readonly host: ReactiveControllerHost,
    private readonly list: () => HTMLElement | null,
    private readonly entries: () => HTMLElement[],
    private readonly move: (from: number, to: number) => void,
    private readonly options: SorterOptions<T> = {}
  ) {
    host.addController(this)
  }

  hostDisconnected() {
    this.withdraw()
    this.dragEnd(false)
  }

  hostUpdated() {
    if (this.drag && !this.unchanged(this.drag)) {
      this.dragEnd(false)
    }
    if (!this.options.handle) {
      return
    }
    const list = this.list() ?? undefined
    if (list !== this.watched) {
      this.watched?.removeEventListener("pointerdown", this.pressed)
      this.watched?.removeEventListener("touchmove", keepStill)
      this.watched = list
      list?.addEventListener("pointerdown", this.pressed)
      list?.addEventListener("touchmove", keepStill, keepStill)
    }
  }

  /** The handles may be within shadow roots, so the list finds out whether one of them has been pressed. */
  private readonly pressed = (e: PointerEvent) => {
    const path = e.composedPath()
    const indexOf = (handles: EventTarget[]) => this.entries().findIndex((_, i) => handles.includes(this.options.handle!(i)!))
    const index = indexOf(path), handle = index == -1 ? undefined : this.options.handle!(index)!
    if (!handle || path.slice(0, path.indexOf(handle)).some(element => element instanceof HTMLElement && (element.isContentEditable || element.matches("input, select, textarea, .fs-move")))) {
      return
    }
    followPointer(e, {
      start: () => {
        // Others may have been added or removed since the press
        this.start(indexOf([handle]), e.clientY)
        this.lift()
      },
      move: ({ clientY }) => this.follow(clientY),
      end: accept => this.dragEnd(accept)
    })
  }

  /**
   * Something is dragged over the list, e.g. an item of a `tree`: takes the `detail` of its `FieldDragEvent`. A line
   * shows where it would be added. Dropping it calls `insert`.
   *
   * @returns the position, undefined if it cannot be dropped there, e.g. on something that lies above the list
   */
  offer({ value, phase, x, y }: Pick<DragDetail<T>, "value" | "phase" | "x" | "y">): number | undefined {
    const list = this.list(), { insert, canInsert, scroll } = this.options
    const element = scroll?.() ?? list, area = element?.getBoundingClientRect()
    let to: number | undefined
    if (list && element && area && insert && phase != "cancel" && x >= area.left && x <= area.right && y >= area.top && y <= area.bottom && !isCovered(element, x, y)) {
      const boxes = this.entries().map(entry => entry.getBoundingClientRect())
      to = nearest(boxes.filter(({ top, height }) => top + height / 2 < y).length, boxes.length, to => canInsert?.(value, to) ?? true)
      if (to !== undefined && phase != "drop") {
        const { left, width, top } = list.getBoundingClientRect(), before = boxes[to - 1]?.bottom, after = boxes[to]?.top
        const line = ((before ?? after ?? top) + (after ?? before ?? top)) / 2
        this.showMarker(list, left, width, Math.min(Math.max(line, area.top + 2), area.bottom - 2))
        this.again = () => this.offer({ value, phase, x, y })
        this.scroll(y, this.again)
        return to
      }
    }
    this.withdraw()
    if (to !== undefined) {
      this.slide(() => insert!(value, to))
    }
    return to
  }

  /** Nothing is offered or dragged anymore. */
  private withdraw() {
    this.scroll()
    this.listening?.abort()
    this.marker?.remove()
    this.marker = undefined
  }

  /** The wheel moves the entries as well. */
  private listen(list: HTMLElement) {
    this.listening = new AbortController()
    const options = { capture: true, signal: this.listening.signal }
    for (const root of [window, ...shadowRoots(list)]) {
      root.addEventListener("scroll", () => this.again(), options)
    }
    return options
  }

  /** In the top layer, so that it is neither cut off nor part of the list. */
  private showMarker(list: HTMLElement, left: number, width: number, y: number) {
    if (!this.marker) {
      this.marker = document.createElement("div")
      this.marker.popover = "manual"
      this.marker.style.cssText = "position:fixed;margin:0;padding:0;border:0;height:4px;border-radius:2px;pointer-events:none;forced-color-adjust:none"
      this.marker.style.background = getComputedStyle(list).getPropertyValue("--formsey-accent-color") || "#1d4ed8"
      document.body.append(this.marker)
      this.marker.showPopover()
      const options = this.listen(list)
      // If nobody tells the end
      for (const type of ["pointerup", "pointercancel"]) {
        window.addEventListener(type, () => this.withdraw(), options)
      }
    }
    this.marker.style.inset = `${y - 2}px auto auto ${left}px`
    this.marker.style.width = width + "px"
  }

  /** Scrolls as long as the pointer is near the edge. `again` adapts everything to the new position. */
  private scroll(y?: number, again?: () => void) {
    cancelAnimationFrame(this.frame)
    const area = y === undefined ? undefined : this.options.scroll?.()
    if (area && again) {
      const { top, bottom } = area.getBoundingClientRect()
      const above = Math.max(top, 0) + SCROLL_EDGE - y!, below = y! - Math.min(bottom, innerHeight) + SCROLL_EDGE
      const step = above > 0 ? -Math.min(above, 3 * SCROLL_EDGE) : below > 0 ? Math.min(below, 3 * SCROLL_EDGE) : 0
      this.frame = step ? requestAnimationFrame(() => {
        const { scrollTop } = area
        area.scrollTop += Math.sign(step) * Math.ceil(Math.abs(step) / 4)
        if (area.scrollTop != scrollTop) {
          again()
        }
      }) : 0
    }
  }

  handle(index: number, label: string): TemplateResult {
    return html`<button type="button" class="fs-move" draggable="true" aria-label=${label} @click=${(e: Event) => e.stopPropagation()} @keydown=${(e: KeyboardEvent) => this.moveKey(e, index)} @dragstart=${this.nativeDrag} @pointerdown=${(e: PointerEvent) => this.dragStart(e, index)} @pointermove=${(e: PointerEvent) => this.dragMove(e)} @pointerup=${() => this.dragEnd()} @pointercancel=${() => this.dragEnd(false)}>${ICON_HANDLE}</button>`
  }

  private async moveKey(e: KeyboardEvent, index: number) {
    const step = e.key == "ArrowUp" ? -1 : e.key == "ArrowDown" ? 1 : 0
    if (step != 0) {
      e.preventDefault()
      e.stopPropagation()
      const handle = e.currentTarget as HTMLElement
      const entries = this.entries()
      let to = index + step
      while (entries[to] && !this.isAllowed(index, to)) {
        to += step
      }
      if (entries[to]) {
        await this.slide(() => this.move(index, to))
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
    // All positions first: after an animation has been started the browser determines them again
    const distances = before.map(([element, top]) => [element, element.isConnected ? top - element.getBoundingClientRect().top : 0] as const)
    for (const [element, distance] of distances) {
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

  private isAllowed(from: number, to: number): boolean {
    return from == to || (this.options.canMove?.(from, to) ?? true)
  }

  private dragStart(e: PointerEvent, index: number) {
    if (e.button != 0 || this.drag || !this.list()) return
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    this.start(index, e.clientY)
  }

  /** Remembers where everything is. */
  private start(index: number, y: number) {
    const list = this.list()
    if (!list || index < 0) return
    // The positions are wrong while the entries still move after the last change
    for (const element of [list, ...this.entries()]) {
      element.getAnimations().forEach(animation => animation.finish())
    }
    const { top } = list.getBoundingClientRect()
    const entries = this.entries().map(element => {
      const box = element.getBoundingClientRect()
      return { element, top: box.top - top, height: box.height }
    })
    this.drag = { index, target: index, start: y - top, y, entries }
  }

  /** From now on the entry is dragged. */
  private lift() {
    const list = this.list()
    if (this.drag && list) {
      this.dragged = this.drag.index
      this.host.requestUpdate()
      list.toggleAttribute("sorting", true)
      this.again = () => this.follow()
      this.listen(list)
    }
  }

  private dragMove(e: PointerEvent) {
    this.follow(e.clientY)
  }

  /** The entry follows the pointer within the list, the others make room for it. Without a position the pointer has not moved. */
  private follow(y?: number) {
    const { drag } = this, list = this.list()
    if (!drag || !list) return
    drag.y = y ?? drag.y
    const { index, entries, start } = drag
    const { top, height, element } = entries[index]
    const distance = drag.y - list.getBoundingClientRect().top - start
    if (this.dragged === undefined) {
      if (Math.abs(distance) < DRAG_THRESHOLD) return
      this.lift()
    }
    const last = entries[entries.length - 1]
    const offset = Math.min(Math.max(distance, entries[0].top - top), last.top + last.height - top - height)
    // Compared with the original positions, so that entries of different heights don't jump back and forth
    const passed = (entry: typeof last, i: number) => {
      const center = entry.top + entry.height / 2
      return i > index ? top + offset + height > center : i < index && top + offset < center
    }
    const count = entries.filter(passed).length
    // Its own position is always allowed
    const target = drag.target = nearest(offset < 0 ? index - count : index + count, entries.length - 1, to => this.isAllowed(index, to)) ?? index
    // The others move by its height and the gap next to it
    const next = entries[index + 1], previous = entries[index - 1]
    const down = next ? next.top - top : 0, up = previous ? top + height - previous.top - previous.height : 0
    entries.forEach((entry, i) => {
      const shift = i == index ? offset : i > index && i <= target ? -down : i < index && i >= target ? up : 0
      entry.element.style.transform = shift ? `translateY(${shift}px)` : ""
    })
    if (this.options.scroll) {
      this.scroll(drag.y, this.again)
    } else if (y !== undefined && height < innerHeight / 2) {
      element.scrollIntoView({ block: "nearest" })
    }
  }

  private async dragEnd(accept = true) {
    const { drag } = this
    if (!drag) return
    this.drag = undefined
    this.dragged = undefined
    this.withdraw()
    this.host.requestUpdate()
    const focused = focusedElement()
    await this.slide(() => {
      this.list()?.toggleAttribute("sorting", false)
      drag.entries.forEach(({ element }) => element.style.transform = "")
      if (accept && drag.target != drag.index && this.unchanged(drag)) {
        this.move(drag.index, drag.target)
      }
    })
    if (!focusedElement()) {
      // An element that is moved loses the focus
      focused?.focus({ preventScroll: true })
    }
  }

  /** The entries may be changed by someone else while the user drags one of them. */
  private unchanged(drag: Drag): boolean {
    const entries = this.entries()
    return drag.entries.length == entries.length && drag.entries.every(({ element }, i) => element === entries[i])
  }
}

/** The position next to `to` that is allowed, from 0 to `last`. Undefined if there is none. */
function nearest(to: number, last: number, allowed: (to: number) => boolean): number | undefined {
  for (let distance = 0; distance <= last; distance++) {
    const found = [to - distance, to + distance].find(position => position >= 0 && position <= last && allowed(position))
    if (found !== undefined) {
      return found
    }
  }
}
