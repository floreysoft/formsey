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
  /** Called when the popup should be closed. `restoreFocus` is true if the focus belongs back to the anchor. */
  close: (restoreFocus: boolean) => void
  /** Makes the popup at least as wide as the anchor. */
  matchWidth?: boolean
}

/** The shadow roots around an element. */
function shadowRoots(element: Element): ShadowRoot[] {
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
 * out of view.
 */
export class PopupController implements ReactiveController {
  private shown: HTMLElement | undefined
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
      document.addEventListener("pointerdown", this.pointerDown, true)
      window.addEventListener("resize", this.position)
      this.roots = shadowRoots(this.host)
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
    }
  }

  private detach() {
    if (this.shown) {
      this.shown = undefined
      this.resizeObserver.disconnect()
      document.removeEventListener("pointerdown", this.pointerDown, true)
      window.removeEventListener("resize", this.position)
      for (const root of [window, ...this.roots]) {
        root.removeEventListener("scroll", this.scrolled, true)
      }
    }
  }

  private pointerDown = (e: Event) => {
    const path = e.composedPath()
    const anchor = this.options.anchor()
    if (this.shown && !path.includes(this.shown) && !(anchor && path.includes(anchor))) {
      this.options.close(false)
    }
  }

  private focusOut = (e: FocusEvent) => {
    if (this.shown && e.relatedTarget instanceof Node && !this.host.contains(e.relatedTarget)) {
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
    if (this.shown && !(e.target instanceof Node && this.shown.contains(e.target))) {
      const anchor = this.options.anchor()
      !anchor || isVisible(anchor, e.target) ? this.position() : this.options.close(false)
    }
  }

  /** Places the popup below the anchor or, if there is more room, above it. */
  private position = () => {
    const anchor = this.options.anchor()
    if (!this.shown || !anchor) {
      return
    }
    const style = this.shown.style
    const rect = anchor.getBoundingClientRect()
    const below = window.innerHeight - rect.bottom
    // Long entries may use the whole width
    style.left = "0"
    style.right = "auto"
    style.maxHeight = "none"
    style.minWidth = this.options.matchWidth ? rect.width + "px" : ""
    const above = this.shown.offsetHeight > below && rect.top > below
    style.top = above ? "auto" : rect.bottom + "px"
    style.bottom = above ? window.innerHeight - rect.top + "px" : "auto"
    style.maxHeight = (above ? rect.top : below) + "px"
    style.left = Math.max(0, Math.min(rect.left, document.documentElement.clientWidth - this.shown.offsetWidth)) + "px"
  }
}
