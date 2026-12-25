import { overlap, parentOf, shiftInto, textOf, visibleArea } from './ErrorArea'

/**
 * The messages of the cells of a table, which has no room for all of them. An invalid cell only has a red frame. Its
 * message appears while the mouse is over the cell or the user is in it, so there is never more than one.
 *
 * It is shown in the top layer like menus and popups: neither the table nor anything around it cuts it off or covers
 * it. The rest of the time it is in the cell without being visible, so that screen readers announce it and read it as
 * the description of the control.
 *
 * What the user has done last decides: a mouse that just lies on the table does not keep the message of the cell from
 * appearing in which the user is working with the keyboard.
 */

/** The message in the top layer. */
let shown: HTMLElement | undefined
/** Notices that its field moves, e.g. because something appears above the table. */
let observer: IntersectionObserver | undefined
/** The field or cell below the mouse, if it has been moved after the focus. */
let pointed: Element | undefined
let byMouse = false
/** Called when the mouse is over another field. */
let pointedChanged = () => { }

/** Whether a message belongs to a cell of a table. Popups and dialogs of a cell contain fields like everywhere else. */
export function isInCell(message: HTMLElement): boolean {
  return !!message.closest("formsey-table .cell, .popup, dialog")?.matches(".cell")
}

/** Shows the messages of cells below the mouse. Adding the same listeners again has no effect. */
export function followMouse(root: Node, changed: () => void) {
  pointedChanged = changed
  root.addEventListener("pointermove", mouseMoved as EventListener)
  root.addEventListener("pointerover", mouseMoved as EventListener)
  root.addEventListener("pointerout", mouseLeft as EventListener)
  // A list has been opened. When it is closed there is only the key or the click that has done it
  root.addEventListener("toggle", updateTip, true)
  root.addEventListener("keyup", updateTip)
  root.addEventListener("click", clicked, true)
  // Events within a shadow root do not leave it
  for (let node: Node | undefined = root; node; node = node instanceof ShadowRoot ? node.host.getRootNode() : undefined) {
    node.addEventListener("scroll", updateTip, true)
  }
}

/** The focus counts until the mouse is moved again. */
export function forgetMouse() {
  byMouse = false
  pointed = undefined
}

/** A finger only gives the focus to a cell. */
function mouseMoved({ type, pointerType, target }: PointerEvent) {
  // Without a movement something has been scrolled below the mouse
  byMouse ||= type == "pointermove"
  if (byMouse && pointerType != "touch") {
    point((target as Element).closest(".lfi, .cell, .popup, dialog") ?? undefined)
  }
}

/** What has been clicked reacts to it first. */
function clicked() {
  requestAnimationFrame(updateTip)
}

function mouseLeft({ currentTarget, relatedTarget }: PointerEvent) {
  if (!(currentTarget as Node).contains(relatedTarget as Node | null)) {
    point(undefined)
  }
}

function point(element: Element | undefined) {
  if (pointed !== element) {
    pointed = element
    updateTip()
    pointedChanged()
  }
}

/** The message of the field below the mouse, unless it belongs to a cell. */
export function pointedMessage(): HTMLElement | undefined {
  return pointed?.querySelector<HTMLElement>(":scope>.lfet:not(.tip)") ?? undefined
}

/** Shows the message of the current cell, moves it to its place or hides it. */
export function updateTip() {
  const message = messageAt(pointed) ?? messageAt(focusedElement())
  const next = message && canBeShown(message) ? message : undefined
  if (shown && shown !== next) {
    hide(shown)
  }
  shown = next
  observer?.disconnect()
  observer = undefined
  if (shown) {
    show(shown)
  }
}

function focusedElement(): Element | null {
  let element = document.activeElement
  while (element?.shadowRoot?.activeElement) {
    element = element.shadowRoot.activeElement
  }
  return element
}

/** The message of the innermost field around an element, or the first one of its cell. */
function messageAt(element: Element | null | undefined): HTMLElement | undefined {
  for (; element?.isConnected && !element.matches(".popup, dialog"); element = parentOf(element)) {
    const isCell = element.matches(".cell"), message = element.querySelector<HTMLElement>(isCell ? ".lfet.tip" : ":scope>.lfet.tip")
    if (message || isCell) {
      return message ?? undefined
    }
  }
}

/** Not if the cell is scrolled out of view, a row is dragged or a list or menu is open. An open menu has the focus. */
function canBeShown(message: HTMLElement): boolean {
  const field = message.parentElement!, rows = message.closest(".rows")!, area = visibleArea(field)
  area.top = Math.max(area.top, rows.querySelector(":scope>.head")?.getBoundingClientRect().bottom ?? 0)
  const fixed = message.closest(".row")?.querySelector(":scope>.fixed")
  // From right to left the fixed columns are scrolled like the others
  if (fixed && !fixed.contains(message) && getComputedStyle(fixed).direction == "ltr") {
    area.left = Math.max(area.left, fixed.getBoundingClientRect().right)
  }
  return overlap(field.getBoundingClientRect(), area) && !rows.hasAttribute("sorting") && !focusedElement()?.closest("[role=menu]") &&
    [...(message.getRootNode() as ShadowRoot).querySelectorAll("[popover]")].every(popup => popup.contains(message) || popup.parentElement!.matches(".tip"))
}

/** Below the field, or above it without room there. */
function show(message: HTMLElement) {
  const text = textOf(message)
  if (!text.hasAttribute("popover")) {
    text.setAttribute("popover", "manual")
    text.showPopover?.()
  }
  const field = message.parentElement!.getBoundingClientRect(), { bottom } = message.getBoundingClientRect()
  const area = visibleArea(message.closest("formsey-table")!)
  setVariables(message, { field: field.width, area: area.right - area.left })
  const { offsetWidth: width, offsetHeight: height } = text, { direction, marginTop } = getComputedStyle(text)
  const left = direction == "rtl" ? field.right - width : field.left, space = height + 2 * parseFloat(marginTop)
  setVariables(message, {
    left: left + shiftInto(area, field, { left, right: left + width, top: bottom, bottom: bottom + space }),
    top: bottom + space > innerHeight && field.top >= space ? field.top - space : bottom
  })
  message.classList.add("open")
  observe(message.parentElement!, field)
}

/** Only the place where the field is now is observed: less of it is visible there as soon as it moves. */
function observe(field: HTMLElement, { left, top, right, bottom }: DOMRect) {
  const { clientWidth, clientHeight } = document.documentElement
  observer = new IntersectionObserver(() => {
    // There is always a first call, also without a movement
    const box = field.getBoundingClientRect()
    if (box.left != left || box.bottom != bottom) {
      updateTip()
    }
  }, {
    root: document,
    rootMargin: [top, clientWidth - right, clientHeight - bottom, left].map(space => -Math.floor(space) + "px").join(" "),
    threshold: Array.from({ length: 101 }, (_, i) => i / 100)
  })
  observer.observe(field)
}

function setVariables({ style }: HTMLElement, values: { [name: string]: number }) {
  Object.entries(values).forEach(([name, value]) => style.setProperty("--fs-error-" + name, `${value}px`))
}

/** It stays in the top layer until it has faded out. */
async function hide(message: HTMLElement) {
  message.classList.remove("open")
  const text = textOf(message)
  await Promise.allSettled(text.getAnimations().map(animation => animation.finished))
  if (!message.classList.contains("open")) {
    text.removeAttribute("popover")
  }
}
