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

/**
 * Shows a popup next to an element. The popup is placed in the top layer, so it
 * is neither clipped nor covered by its surroundings. It closes on Escape, on a
 * click outside and when the focus moves elsewhere.
 */
export class PopupController implements ReactiveController {
  private shown: HTMLElement | undefined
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
      this.resizeObserver.observe(popup)
      document.addEventListener("pointerdown", this.pointerDown, true)
      window.addEventListener("resize", this.position)
      window.addEventListener("scroll", this.scrolled, true)
      this.position()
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
      window.removeEventListener("scroll", this.scrolled, true)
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
      this.position()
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
    style.maxHeight = "none"
    style.minWidth = this.options.matchWidth ? rect.width + "px" : ""
    const above = this.shown.offsetHeight > below && rect.top > below
    style.top = above ? "auto" : rect.bottom + "px"
    style.bottom = above ? window.innerHeight - rect.top + "px" : "auto"
    style.maxHeight = (above ? rect.top : below) + "px"
    style.left = Math.max(0, Math.min(rect.left, document.documentElement.clientWidth - this.shown.offsetWidth)) + "px"
    style.right = "auto"
  }
}
