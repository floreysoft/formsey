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
/** The field or cell below the mouse, if it has been moved after the focus. */
let pointed: Element | undefined
let byMouse = false

/** Whether a message belongs to a cell of a table. Popups and dialogs of a cell contain fields like everywhere else. */
export function isInCell(message: HTMLElement): boolean {
  return !!message.closest("formsey-table .cell, .popup, dialog")?.matches(".cell")
}

/** Shows the messages of cells below the mouse. Adding the same listeners again has no effect. */
export function followMouse(root: Node) {
  root.addEventListener("pointermove", mouseMoved as EventListener)
  root.addEventListener("pointerover", mouseMoved as EventListener)
  root.addEventListener("pointerout", mouseLeft as EventListener)
  // A list or a menu has been opened, or closed with a key
  root.addEventListener("toggle", updateTip, true)
  root.addEventListener("keyup", updateTip)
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

function mouseLeft({ currentTarget, relatedTarget }: PointerEvent) {
  if (!(currentTarget as Node).contains(relatedTarget as Node | null)) {
    point(undefined)
  }
}

function point(element: Element | undefined) {
  if (pointed !== element) {
    pointed = element
    updateTip()
  }
}

/** Shows the message of the current cell, moves it to its place or hides it. */
export function updateTip() {
  const message = messageAt(pointed) ?? messageAt(focusedElement())
  const next = message && canBeShown(message) ? message : undefined
  if (shown && shown !== next) {
    hide(shown)
  }
  shown = next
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

/** Not if the cell is scrolled out of view, a row is dragged or a list or menu is open. */
function canBeShown(message: HTMLElement): boolean {
  const field = message.parentElement!, rows = message.closest(".rows")!, area = visibleArea(field)
  area.top = Math.max(area.top, rows.querySelector(":scope>.head")?.getBoundingClientRect().bottom ?? 0)
  return overlap(field.getBoundingClientRect(), area) && !rows.hasAttribute("sorting") &&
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
