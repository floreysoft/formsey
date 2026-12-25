import { areaAround, isPage, overlap, scrollersOf, shiftInto, textOf, type Bounds } from './ErrorArea'
import { followMouse, forgetMouse, isInCell, pointedMessage, updateTip } from './ErrorTip'

/**
 * Finds the best place for the messages of fields with an error.
 *
 * The style sheet decides how a message looks. As a pill it lies directly below the control, on top of what comes
 * next, and takes no room. It contains the whole text, for which it can be wider than a small field. This file only
 * adds what CSS cannot know:
 *
 * - how wide the area around the field is (`--fs-error-area`), and how far a message has to move to stay in it
 *   (`--fs-error-shift`)
 * - whether it would lie on another message. Then it ends before the next one (class `tight`, `--fs-error-room`) as
 *   long as the user is not in the field. The mouse gives it its full width (class `wide`), unless it would hide the
 *   focused field then
 * - whether there is room below. If not, e.g. for the last field of a scrolled area, the message is above the control
 *   (class `up`), beside the label. Without enough room there it gets a line of its own (class `room`)
 * - where a table ends that is less high than its place in the layout (`--fs-error-offset`)
 * - whether the user is in a field below the message, which fades out meanwhile (class `away`)
 * - whether it belongs to a cell of a table (class `tip`), see ErrorTip.ts
 *
 * All messages are measured together, so that the number of layouts does not depend on the number of errors.
 */

/** What is left between a message and the end of the area, in pixels. */
const MARGIN = 2
/** What is left between a message and the label or another message beside it, in pixels. */
const GAP = 6
/** How much higher than the label a message beside it may be, in pixels: enough for two lines. */
const REACH = 12

interface Pill {
  message: HTMLElement
  text: HTMLElement
  /** Where the message can be seen, if necessary after scrolling. */
  area: Bounds
  /** The lower edge of the control. */
  edge: Bounds
  /** The message. */
  box: Bounds
  /** How far it is moved to stay in the area. */
  shift: number
  /** The width it has if it cannot be as wide as it could. */
  room?: number
  place?: "up" | "room"
}

const messages = new Set<HTMLElement>()
/** Messages that have not been placed yet. */
const added = new Set<HTMLElement>()
/** The texts that have been placed. */
const placed = new Map<Element, string | null>()
/** The messages that are visible all the time. */
let visible: HTMLElement[] = []
/** The one that is wider because of the mouse. */
let wide: HTMLElement | undefined
/**
 * Areas in which there is nothing to scroll. They have the attribute `data-open`, with which the style sheet lets
 * messages lie across the edges of some of them.
 */
let opened: HTMLElement[] = []
/** Everything whose size has an influence on the messages. */
let observed = new Set<Element>()
let observer: ResizeObserver | undefined
let frame = 0

/** To be used as `ref` of the element with a message, which contains a single element with the text. */
export function placeError(element?: Element) {
  if (element) {
    messages.add(element as HTMLElement)
    added.add(element as HTMLElement)
  }
  schedule()
}

/** Everything happens at once before the browser draws the next frame, so nobody sees a message in the wrong place. */
function schedule() {
  frame ||= requestAnimationFrame(() => {
    frame = 0
    place()
  })
}

function place() {
  messages.forEach(message => message.isConnected || messages.delete(message))
  placed.clear()
  // Those in a line of their own need no place, those of hidden fields have to wait
  const pills = [...messages].filter(message => message.getClientRects().length && getComputedStyle(message).position == "relative")
  const tips = new Set(pills.filter(isInCell))
  visible = pills.filter(message => !tips.has(message))
  messages.forEach(message => setClass(message, "tip", tips.has(message)))
  const limits = new Set<Element>(messages)
  tips.forEach(message => limits.add(message.closest(".rows")!))
  opened.forEach(element => element.removeAttribute("data-open"))
  opened = []
  if (visible.length) {
    placeVisible(limits)
  }
  new Set(pills.map(message => message.getRootNode())).forEach(root => {
    // Adding the same listener again has no effect
    root.addEventListener("focusin", focusMoved)
    root.addEventListener("focusout", focusMoved)
    followMouse(root, widen)
  })
  added.clear()
  updateTip()
  observe(limits)
}

function placeVisible(limits: Set<Element>) {
  const scrollers = scrollersOf(visible)
  const positions = [...scrollers, ...document.scrollingElement ? [document.scrollingElement] : []].map(element => ({ element, top: element.scrollTop, left: element.scrollLeft }))
  const pills = measureAll(scrollers, limits)
  shareRoom(pills.filter(pill => widthOf(pill.box) > widthOf(pill.edge) && isCovered(pill, pills)), pills)
  moveUp(pills.filter(({ box, area }) => box.bottom + MARGIN > area.bottom), pills)
  const lying = pills.filter(({ place }) => place != "room")
  // With long messages in many small fields it is not possible to see all of them. The first ones are corrected first
  const ranks = new Map(lying.map((pill, i) => [pill, isCovered(pill, lying) ? lying.length - i : undefined]))
  pills.forEach(pill => {
    const { message, text, shift, room, place } = pill
    text.style.maxWidth = ""
    setVariable(message, "shift", shift)
    setVariable(message, "room", room)
    setVariable(message, "rank", ranks.get(pill), "")
    setClass(message, place ?? "tight", !!place || room !== undefined)
  })
  // Without the messages the content was shorter for a moment
  positions.filter(({ element, top, left }) => element.scrollTop != top || element.scrollLeft != left).forEach(({ element, top, left }) => element.scrollTo({ top, left, behavior: "instant" }))
  visible.filter(message => added.has(message)).forEach(reveal)
  fade()
}

/** Measures first the areas without the messages, then the messages below their controls. */
function measureAll(scrollers: Set<HTMLElement>, limits: Set<Element>): Pill[] {
  visible.forEach(message => {
    ["up", "room", "tight"].forEach(name => setClass(message, name, false))
    // Without a box it would appear again
    textOf(message).style.position = "fixed"
  })
  opened = [...scrollers].filter(({ scrollWidth, clientWidth, scrollHeight, clientHeight }) => scrollWidth <= clientWidth && scrollHeight <= clientHeight)
  opened.forEach(element => element.setAttribute("data-open", ""))
  const areas = new Map<Element, Bounds>()
  const pills = visible.map(message => ({ message, text: textOf(message), area: areaAround(message, areas, limits), edge: message.getBoundingClientRect(), offset: offsetOf(message, limits) }))
  pills.forEach(({ message, text, area, offset }) => {
    setVariable(message, "area", widthOf(area))
    setVariable(message, "offset", offset || undefined)
    text.style.position = ""
  })
  return pills.map(pill => {
    const box = measure(pill), shift = shiftInto(pill.area, pill.edge, box)
    return { ...pill, shift, box: { ...box, left: box.left + shift, right: box.right + shift } }
  })
}

/** Messages that would lie on each other end where the next one begins, but none is narrower than its field. */
function shareRoom(crowded: Pill[], pills: Pill[]) {
  crowded.forEach(pill => {
    const { message, text, area, edge, box } = pill, { top } = message.parentElement!.getBoundingClientRect()
    const beside = pills.filter(other => other !== pill && other.edge.top > top && other.edge.top < box.bottom).map(({ edge }) => edge)
    pill.room = Math.max(widthOf(edge), Math.min(widthOf(box), isRightToLeft(text) ?
      edge.right - Math.max(area.left + GAP, ...beside.map(({ right }) => right + GAP).filter(end => end <= edge.left + GAP)) :
      Math.min(area.right - GAP, ...beside.map(({ left }) => left - GAP).filter(end => end >= edge.right - GAP)) - edge.left))
  })
  crowded.forEach(({ text, room }) => text.style.maxWidth = `${room}px`)
  crowded.forEach(pill => pill.box = measure(pill))
}

/** A message above its control must hide neither the label nor another message nor much of the field before. */
function moveUp(low: Pill[], pills: Pill[]) {
  const others = pills.filter(pill => !low.includes(pill))
  low.forEach(({ message }) => setClass(message, "up", true))
  const limits = low.map(pill => {
    const { message, text, area } = pill, { left, right, top: bottom } = message.getBoundingClientRect()
    const label = message.parentElement!.querySelector(":scope>.lfl"), range = document.createRange()
    label && range.selectNodeContents(label)
    const line = { left, right, top: label?.getBoundingClientRect().top ?? bottom - 1, bottom }
    const taken = [...label ? range.getClientRects() : [], ...others.map(({ box }) => box)].filter(bounds => overlap(line, bounds))
    pill.room = Math.max(0, Math.floor(isRightToLeft(text) ?
      Math.min(right, ...taken.map(({ left }) => left - GAP)) - left :
      right - Math.max(left, ...taken.map(({ right }) => right + GAP))))
    return Math.max(area.top, label ? line.top - REACH : area.top)
  })
  low.forEach(({ text, room }) => text.style.maxWidth = `${room}px`)
  low.forEach(pill => pill.box = measure(pill))
  low.forEach((pill, i) => {
    pill.place = pill.room && pill.box.top >= limits[i] && !isCovered(pill, others) ? "up" : "room"
    setClass(pill.message, "up", pill.place == "up")
  })
}

function isCovered(pill: Pill, pills: Pill[]): boolean {
  return pills.some(other => other !== pill && overlap(pill.box, other.box))
}

function widthOf({ left, right }: Bounds): number {
  return right - left
}

function isRightToLeft(element: Element): boolean {
  return getComputedStyle(element).direction == "rtl"
}

/** Every change of an attribute costs time, because the style of all elements around it depends on the messages. */
function setClass({ classList }: HTMLElement, name: string, on: boolean) {
  if (classList.contains(name) != on) {
    classList.toggle(name)
  }
}

function setVariable({ style }: HTMLElement, name: string, value: number | undefined, unit = "px") {
  const property = "--fs-error-" + name, text = value === undefined ? "" : value + unit
  if (style.getPropertyValue(property) != text) {
    style.setProperty(property, text)
  }
}

/** How far a message has to move up to be directly below its table. */
function offsetOf(message: HTMLElement, limits: Set<Element>): number {
  const { parentElement, previousElementSibling } = message
  if (parentElement!.parentElement?.localName != "formsey-table" || !previousElementSibling) {
    return 0
  }
  const parts = [...previousElementSibling.children].filter(part => !part.matches(".fbg"))
  parts.forEach(part => limits.add(part))
  return parts.length ? Math.min(0, Math.max(...parts.map(part => part.getBoundingClientRect().bottom)) - message.getBoundingClientRect().top) : 0
}

/** Where the text is, without the movement with which it appears. */
function measure({ message, text }: Pick<Pill, "message" | "text">): Bounds {
  const box = message.getBoundingClientRect(), left = box.left + text.offsetLeft, top = box.top + text.offsetTop
  return { left, top, right: left + text.offsetWidth, bottom: top + text.offsetHeight }
}

/** The first field with an error gets the focus before its message exists. The user has to see both. */
function reveal(message: HTMLElement) {
  const field = message.parentElement!
  if (focusedElement(message)?.closest(".lfw") === field && field.offsetHeight < innerHeight / 2) {
    textOf(message).scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" })
  }
}

/** The focused element or the component it belongs to. */
function focusedElement(message: HTMLElement): Element | null {
  return (message.getRootNode() as ShadowRoot).activeElement
}

/** Between two fields nothing has the focus for a moment. */
function focusMoved() {
  forgetMouse()
  requestAnimationFrame(() => {
    fade()
    updateTip()
  })
}

/** Whether a message lies on the focused field, if that is not its own one. */
function hidesFocus(message: HTMLElement): boolean {
  const focused = focusedElement(message), field = focused?.closest(".lfw")
  if (!focused || isPage(focused) || message.parentElement!.contains(focused)) {
    return false
  }
  return overlap((field && !field.contains(message) ? field : focused).getBoundingClientRect(), textOf(message).getBoundingClientRect())
}

/** The field the user is in must not be hidden by the message of another one. The mouse has no influence on that. */
function fade() {
  wide && setClass(wide, "wide", false)
  const covers = visible.map(hidesFocus)
  visible.forEach((message, i) => setClass(message, "away", covers[i]))
  widen()
}

/** With the mouse over its field a message gets its full width, but not on top of the field the user is in. */
function widen() {
  wide && setClass(wide, "wide", false)
  const message = pointedMessage()
  wide = message?.matches(".tight") ? message : undefined
  if (wide) {
    setClass(wide, "wide", true)
    setClass(wide, "wide", !hidesFocus(wide))
  }
}

/** The messages are placed again if the size of a field, of its message or of anything around them changes. */
function observe(elements: Set<Element>) {
  messages.forEach(message => {
    const text = textOf(message)
    elements.add(text)
    placed.set(text, text.textContent)
  })
  observer ??= new ResizeObserver(entries => {
    // The same text changes its size while the user is in the field
    if (entries.some(({ target }) => !placed.has(target) || placed.get(target) !== target.textContent)) {
      schedule()
    }
  })
  observed.forEach(element => elements.has(element) || observer!.unobserve(element))
  // An element that is observed again would be reported again
  elements.forEach(element => observed.has(element) || observer!.observe(element))
  observed = elements
  if (elements.size) {
    addEventListener("resize", schedule)
  } else {
    removeEventListener("resize", schedule)
  }
}
