import { shadowRoots } from './Popup';

/** What happens while something is dragged. */
export interface DragHandlers {
  /** The pointer has moved far enough, or the finger has been held long enough. The event is the one of the press. */
  start: (e: PointerEvent) => void
  move: (e: PointerEvent) => void
  /** `accept` is false if the user or the browser has cancelled it. */
  end: (accept: boolean, e: PointerEvent) => void
}

/** Up to this distance in px it is still a click. A finger may move further until it has been held long enough. */
const THRESHOLD = 4, FINGER_THRESHOLD = 10
/** How long a finger has to be held in ms. Before that it scrolls. */
const LONG_PRESS = 400

let dragging = false
/** The presses that are followed: of two things within each other that can be dragged only the inner one is. */
const followed = new WeakSet<PointerEvent>()

/**
 * Listener for `touchmove` of everything that can be dragged with a finger:
 * the page is not scrolled meanwhile. Browsers only ask listeners that have been
 * there before the finger.
 */
export const keepStill = {
  handleEvent(e: Event) {
    if (dragging && e.cancelable) {
      e.preventDefault()
    }
  },
  passive: false
}

/**
 * Follows a mouse, a pen or a finger from a `pointerdown` on until it is
 * released. Without a movement it stays a click. A finger has to be held for a
 * moment, otherwise it scrolls. Escape cancels.
 */
export function followPointer(press: PointerEvent, { start, move, end }: DragHandlers) {
  if (press.button != 0 || !press.isPrimary || dragging || followed.has(press)) {
    return
  }
  followed.add(press)
  const finger = press.pointerType == "touch"
  const controller = new AbortController(), options = { capture: true, signal: controller.signal }
  let started = false, last = press

  const begin = () => {
    started = dragging = true
    try {
      // Also outside of the window and above other pages. This element is never removed
      document.documentElement.setPointerCapture(press.pointerId)
    } catch {
      // The pointer is gone already, which is told by the next event
    }
    start(press)
  }
  const stop = (accept: boolean) => {
    clearTimeout(timer)
    controller.abort()
    if (started) {
      dragging = false
      // The click that belongs to the release
      const ignore = (e: Event) => { e.stopPropagation(); e.preventDefault() }
      window.addEventListener("click", ignore, true)
      setTimeout(() => window.removeEventListener("click", ignore, true))
      end(accept, last)
    }
  }
  const timer = finger ? setTimeout(begin, LONG_PRESS) : undefined

  const listen = <T extends Event>(type: string, listener: (e: T) => void) => window.addEventListener(type, listener as EventListener, options)
  const prevent = (e: Event) => e.preventDefault()
  listen<PointerEvent>("pointermove", e => {
    if (e.pointerId != press.pointerId) {
      return
    }
    last = e
    if (!started) {
      const distance = Math.hypot(e.clientX - press.clientX, e.clientY - press.clientY)
      if (finger) {
        distance > FINGER_THRESHOLD && stop(false)
        return
      }
      if (distance < THRESHOLD) {
        return
      }
      begin()
    }
    move(e)
  })
  listen<PointerEvent>("pointerup", e => e.pointerId == press.pointerId && stop(true))
  // The release got lost, e.g. in a dialog of the browser
  listen<PointerEvent>("pointerdown", e => e.isPrimary && stop(false))
  listen<PointerEvent>("pointercancel", e => e.pointerId == press.pointerId && stop(false))
  listen<KeyboardEvent>("keydown", e => {
    if (started && e.key == "Escape") {
      e.preventDefault()
      e.stopPropagation()
      stop(false)
    }
  })
  // A finger that is held does not open a menu, but the event may come just before it drags. If the press of a mouse opens
  // one, e.g. with Ctrl on a Mac, nothing is dragged
  listen("contextmenu", e => {
    if (started) {
      e.preventDefault()
      e.stopPropagation()
    } else if (!finger) {
      stop(false)
    }
  })
  // The browser does not drag pictures and links
  listen("dragstart", prevent)
  // No text is selected. This event does not leave a shadow root
  for (const root of [window, ...shadowRoots(press.composedPath()[0] as Element)]) {
    root.addEventListener("selectstart", prevent, options)
  }
}
