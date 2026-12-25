import type { ReactiveController, ReactiveControllerHost } from "lit";
import { transition } from "./helpers";

/** What a {@link PopupController} needs to know about its field. */
export interface PopupOptions {
  /** Whether the popup is rendered at the moment. */
  isOpen: () => boolean
  /** The popup, an element with `popover="manual"`. */
  popup: () => HTMLElement | null
  /** The element the popup is attached to. */
  anchor: () => HTMLElement | null | undefined
  /** A position within the window instead of an element. */
  point?: () => { x: number, y: number } | undefined
  /** Called when the popup should be closed. `restoreFocus` is true if the focus belongs back to the anchor. */
  close: (restoreFocus: boolean) => void
  /** Makes the popup at least as wide as the anchor. */
  matchWidth?: boolean | (() => boolean)
  /** A higher popup is scrolled. By default it uses the whole room next to the anchor. */
  maxHeight?: () => string | undefined
  /** Called after a click outside has closed the popup. */
  clickedOutside?: () => void
  /** @deprecated Has no effect anymore: the second click of a double click is always ignored. */
  ignoreDoubleClick?: () => boolean
}

/** The press of a mouse, a finger or a pen. */
type Press = Pick<PointerEvent, "button" | "pointerType" | "clientX" | "clientY" | "timeStamp">

/** The last one anywhere on the page. */
let lastPress: Press | undefined
globalThis.window?.addEventListener?.("pointerdown", ({ button, pointerType, clientX, clientY, timeStamp }) => lastPress = { button, pointerType, clientX, clientY, timeStamp }, true)

/** Whether something happens because of a mouse, a finger or a pen instead of a key. */
export function pressedRecently(time = 1000): boolean {
  return !!lastPress && performance.now() - lastPress.timeStamp < time
}

/** What belongs to the first click if it follows within this time in ms and distance in px. */
const DOUBLE_CLICK_TIME = 500, DOUBLE_CLICK_DISTANCE = 5
/** Fingers are less precise, and what the browser counts as a second click is one. */
const DOUBLE_TAP_DISTANCE = 30

/**
 * Swallows the second click of a double click or double tap at this place, so
 * that it does not reach what has been below a popup that has been closed by the
 * first one. If a popup has been opened, the user may choose something in it at
 * once: then only what the browser counts as a second click is swallowed.
 */
function ignoreSecondClick({ clientX, clientY, pointerType }: Press, opened: boolean) {
  const counted = opened && pointerType != "touch"
  const types = ["touchstart", "touchend", "mousedown", "mouseup", "click", "dblclick"] as const
  const start = performance.now()
  const ignore = (e: MouseEvent | TouchEvent) => {
    if (!(e instanceof UIEvent)) {
      // The click event of a field
      return
    }
    const place = "changedTouches" in e ? e.changedTouches[0] : e
    // The system may allow more time for a double click, then it is counted as one
    if ((e.detail > 1 || !counted && performance.now() - start < DOUBLE_CLICK_TIME) && Math.hypot(place.clientX - clientX, place.clientY - clientY) < (e.detail > 1 || pointerType == "touch" ? DOUBLE_TAP_DISTANCE : DOUBLE_CLICK_DISTANCE)) {
      e.stopImmediatePropagation()
      if (place === e) {
        // Neither a focus nor a selected word. The listeners of touches are passive
        e.preventDefault()
      }
    } else {
      stop()
    }
  }
  const stop = () => types.forEach(type => window.removeEventListener(type, ignore, true))
  types.forEach(type => window.addEventListener(type, ignore, true))
  setTimeout(stop, 2 * DOUBLE_CLICK_TIME)
}

/** The shadow roots around an element. */
export function shadowRoots(element: Element): ShadowRoot[] {
  const root = element.getRootNode()
  return root instanceof ShadowRoot ? [root, ...shadowRoots(root.host)] : []
}

/** Whether at least a part of an element can be seen after something has been scrolled. */
function isVisible(element: Element, scrolled: EventTarget | null): boolean {
  if (scrolled instanceof Element && ![element, ...shadowRoots(element).map(root => root.host)].some(node => scrolled.contains(node))) {
    return true
  }
  const area = scrolled instanceof Element ? scrolled.getBoundingClientRect() : new DOMRect(0, 0, window.innerWidth, window.innerHeight)
  const { top, right, bottom, left } = element.getBoundingClientRect()
  return bottom > area.top && top < area.bottom && right > area.left && left < area.right
}

/**
 * Shows a popup next to an element. The popup is placed in the top layer, so it
 * is neither clipped nor covered by its surroundings. It closes on Escape, on a
 * click outside, when the focus moves elsewhere and when its anchor is scrolled
 * out of view. At a position it closes when the user turns the wheel outside of
 * it, because it would lie next to something else.
 *
 * A double click counts as one click if the first one opens the popup or closes
 * it by something in the popup.
 */
export class PopupController implements ReactiveController {
  private shown: HTMLElement | undefined
  /** The last click or tap, if it was in the popup. */
  private pressed: Press | undefined
  /** Where scrolling is noticed: events within a shadow root do not leave it. */
  private roots: Node[] = []
  private readonly resizeObserver = new ResizeObserver(() => requestAnimationFrame(this.position))

  constructor(private readonly host: ReactiveControllerHost & HTMLElement, private readonly options: PopupOptions) {
    host.addController(this)
  }

  hostConnected() {
    this.host.addEventListener("keydown", this.keyDown)
    this.host.addEventListener("focusout", this.focusOut)
  }

  hostDisconnected() {
    this.host.removeEventListener("keydown", this.keyDown)
    this.host.removeEventListener("focusout", this.focusOut)
    this.detach()
    if (this.options.isOpen()) {
      this.options.close(false)
    }
  }

  hostUpdated() {
    const popup = this.options.isOpen() ? this.options.popup() : null
    if (popup && popup !== this.shown) {
      this.detach()
      this.shown = popup
      popup.showPopover?.()
      if (lastPress?.button === 0 && pressedRecently(DOUBLE_CLICK_TIME)) {
        ignoreSecondClick(lastPress, true)
      }
      document.addEventListener("pointerdown", this.pointerDown, true)
      window.addEventListener("resize", this.position)
      if (this.options.point?.()) {
        document.addEventListener("wheel", this.wheel, { capture: true, passive: true })
      }
      this.roots = shadowRoots(this.options.anchor() ?? this.host)
      for (const root of [window, ...this.roots]) {
        root.addEventListener("scroll", this.scrolled, true)
      }
      this.position()
      // A form in the popup gets its layout within the first frame, which the observer would report as an error
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (this.shown === popup) {
          this.position()
          this.resizeObserver.observe(popup)
        }
      }))
      // Comes out of the anchor
      transition(popup, [{ opacity: 0, transform: `translateY(${popup.style.top == "auto" ? 6 : -6}px)` }, { opacity: 1, transform: "none" }])
    } else if (!popup) {
      this.detach()
    } else if (!popup.style.left) {
      // The host has rendered the style of the popup again
      this.position()
    }
  }

  private detach() {
    if (this.shown) {
      this.shown = undefined
      if (this.pressed && this.pressed === lastPress && pressedRecently()) {
        ignoreSecondClick(this.pressed, false)
      }
      this.pressed = undefined
      this.resizeObserver.disconnect()
      document.removeEventListener("pointerdown", this.pointerDown, true)
      document.removeEventListener("wheel", this.wheel, true)
      window.removeEventListener("resize", this.position)
      for (const root of [window, ...this.roots]) {
        root.removeEventListener("scroll", this.scrolled, true)
      }
    }
  }

  private pointerDown = (e: MouseEvent) => {
    const path = e.composedPath()
    const anchor = this.options.anchor()
    this.pressed = this.shown && path.includes(this.shown) ? lastPress : undefined
    if (this.shown && !this.pressed && !(anchor && path.includes(anchor))) {
      this.options.close(false)
      this.options.clickedOutside?.()
    }
  }

  private wheel = (e: Event) => {
    if (this.shown && !e.composedPath().includes(this.shown)) {
      this.options.close(true)
    }
  }

  private focusOut = (e: FocusEvent) => {
    // The anchor may be outside of the host. A click on it has its own meaning
    if (this.shown && e.relatedTarget instanceof Node && !this.host.contains(e.relatedTarget) && !this.options.anchor()?.contains(e.relatedTarget)) {
      this.options.close(false)
    }
  }

  private keyDown = (e: KeyboardEvent) => {
    if (this.shown && e.key == "Escape") {
      // Only the innermost popup closes
      e.preventDefault()
      e.stopPropagation()
      this.options.close(true)
    }
  }

  private scrolled = (e: Event) => {
    if (this.shown && !this.options.point?.() && !(e.target instanceof Node && this.shown.contains(e.target))) {
      const anchor = this.options.anchor()
      !anchor || isVisible(anchor, e.target) ? this.position() : this.options.close(false)
    }
  }

  /** Places the popup below the anchor or, if there is more room, above it. */
  private position = () => {
    const point = this.options.point?.(), anchor = this.options.anchor()
    // The window may have become smaller, e.g. because a phone has been turned
    const rect = point ? new DOMRect(point.x, Math.min(point.y, window.innerHeight)) : anchor?.getBoundingClientRect()
    if (!this.shown || !rect) {
      return
    }
    if (!point && !anchor!.isConnected) {
      this.options.close(true)
      return
    }
    const { style, scrollTop } = this.shown
    const { matchWidth } = this.options
    const maxHeight = this.options.maxHeight?.()
    const below = window.innerHeight - rect.bottom
    // Long entries may use the whole width
    style.left = "0"
    style.right = "auto"
    style.maxHeight = maxHeight || "none"
    style.minWidth = (typeof matchWidth == "function" ? matchWidth() : matchWidth) ? rect.width + "px" : ""
    const above = this.shown.offsetHeight > below && rect.top > below
    style.top = above ? "auto" : rect.bottom + "px"
    style.bottom = above ? window.innerHeight - rect.top + "px" : "auto"
    const room = (above ? rect.top : below) + "px"
    style.maxHeight = maxHeight ? `min(${room}, ${maxHeight})` : room
    style.left = Math.max(0, Math.min(rect.left, document.documentElement.clientWidth - this.shown.offsetWidth)) + "px"
    // Has been lost if the whole content was visible for a moment
    this.shown.scrollTop = scrollTop
  }
}
