/**
 * Finds the best place for the messages of fields with an error.
 *
 * The style sheet decides how a message looks. As a pill it lies directly below the control, on top of what comes
 * next, and takes no room. This file only adds what CSS cannot know:
 *
 * - whether there is room below. If not, e.g. for the last field of a scrolled area, the message is above the control
 *   (class `up`), beside the label. Without any room there either it gets a line of its own (class `room`)
 * - whether the whole text has to be on the other side (class `turn`)
 * - where a table ends that is less high than its place in the layout (`--fs-error-offset`)
 * - how wide the whole text can be if the field is narrow (`--fs-error-width` and `--fs-error-shift`)
 * - whether the user is in a field below the message, which fades out meanwhile (class `away`)
 *
 * All messages are measured together, so that the number of layouts does not depend on the number of errors.
 */

/** What is left between a message and the end of the area, in pixels. */
const MARGIN = 2
/** What is left between a message above the control and the label or another message, in pixels. */
const GAP = 6
/** A long message above the control that would be narrower gets a line of its own, in pixels. */
const MIN_WIDTH = 120

interface Bounds { left: number, top: number, right: number, bottom: number }

interface Pill {
  message: HTMLElement
  /** The element with the text. */
  text: HTMLElement
  /** Where the message can be seen, if necessary after scrolling. */
  area: Bounds
  /** The message as it is shown first. A long text is cut off. */
  short: Bounds
  /** The message with its whole text, as it is shown while the user is in the field. */
  whole: Bounds
  /** The message above the control, as it is shown first and with its whole text. Only known if one of the messages needs it. */
  shortAbove?: Bounds
  wholeAbove?: Bounds
  /** The classes of the message. */
  place: Place
  /** The width above the control if there is less than the message needs. */
  beside?: number
}

type Place = "" | "turn" | "up" | "up turn" | "room"

const messages = new Set<HTMLElement>()
/** Messages that have not been placed yet. */
const added = new Set<HTMLElement>()
/** The texts that have been placed. */
const placed = new Map<Element, string | null>()
/**
 * Areas that do not have to be scrolled. Their attribute `data-open` contains `x` and `y` for the directions without
 * anything to scroll. With both the style sheet lets messages lie across the edges of some of them.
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
  const limits = new Set<Element>(messages)
  const visible = displayed()
  const scrollers = scrollersOf(visible)
  const positions = [...scrollers, ...document.scrollingElement ? [document.scrollingElement] : []].map(element => ({ element, top: element.scrollTop, left: element.scrollLeft }))
  opened.forEach(element => element.removeAttribute("data-open"))
  opened = []
  if (visible.length) {
    const pills = measureAll(visible, scrollers, limits)
    choosePlaces(pills)
    pills.forEach((pill, i) => {
      const { message, area, whole, wholeAbove, place, beside } = pill
      const { left, right } = place == "up" || place == "turn" ? wholeAbove! : whole
      message.style.setProperty("--fs-error-shift", `${Math.max(Math.min(0, area.right - right), area.left - left)}px`)
      place && message.classList.add(...place.split(" "))
      beside && message.style.setProperty("--fs-error-beside", `${beside}px`)
      // The cells of a column that stays visible cover each other. The one with the message has to be on top
      message.closest<HTMLElement>(".fixed")?.style.setProperty("--fs-error-rank", String(isUp(pill) ? i + 1 : pills.length - i))
    })
    // Without the messages the content was shorter for a moment
    positions.filter(({ element, top, left }) => element.scrollTop != top || element.scrollLeft != left).forEach(({ element, top, left }) => element.scrollTo({ top, left, behavior: "instant" }))
    visible.filter(message => added.has(message)).forEach(reveal)
    fade()
    new Set(visible.map(message => message.getRootNode())).forEach(root => {
      // Adding the same listener again has no effect
      root.addEventListener("focusin", fadeSoon)
      root.addEventListener("focusout", fadeSoon)
    })
  }
  added.clear()
  observe(limits)
}

/** The messages that look like pills. Those in a line of their own need no place, those of hidden fields have to wait. */
function displayed(): HTMLElement[] {
  return [...messages].filter(message => message.isConnected && message.getClientRects().length && getComputedStyle(message).position == "relative")
}

/** Measures first the areas without the messages, then the messages. */
function measureAll(visible: HTMLElement[], scrollers: Set<HTMLElement>, limits: Set<Element>): Pill[] {
  visible.forEach(message => {
    removeClasses(message, "up", "turn", "room")
    message.style.removeProperty("--fs-error-beside")
    if (message.parentElement!.matches(":hover, :focus-within")) {
      message.classList.add("short")
    }
    // Without a box it would appear again
    textOf(message).style.position = "fixed"
  })
  const directions = [...scrollers].map(element => ({ element, open: [element.scrollWidth <= element.clientWidth && "x", element.scrollHeight <= element.clientHeight && "y"].filter(Boolean).join(" ") }))
  opened = directions.filter(({ open }) => open).map(({ element, open }) => {
    element.setAttribute("data-open", open)
    return element
  })
  const areas = new Map<Element, Bounds>()
  const pills = visible.map(message => ({ message, text: textOf(message), area: areaAround(message, areas, limits), place: "" }) as Pill)
  const offsets = visible.map(message => offsetOf(message, limits))
  pills.forEach(({ message, text, area }, i) => {
    message.style.setProperty("--fs-error-width", `${area.right - area.left}px`)
    offsets[i] ? message.style.setProperty("--fs-error-offset", `${offsets[i]}px`) : message.style.removeProperty("--fs-error-offset")
    text.style.position = ""
  })
  const cut = pills.filter(pill => {
    pill.short = pill.whole = measure(pill)
    return pill.text.scrollWidth > pill.text.clientWidth
  })
  pills.forEach(({ message }) => removeClasses(message, "short"))
  cut.forEach(({ message }) => message.classList.add("whole"))
  cut.forEach(pill => pill.whole = measure(pill))
  if (pills.some(pill => !fitsBelow(pill, pill.whole))) {
    pills.forEach(({ message }) => message.classList.add("up"))
    pills.forEach(pill => {
      const { short, whole } = pill, { left, right, bottom, top } = pill.wholeAbove = measure(pill)
      const width = short.right - short.left, atStart = getComputedStyle(pill.message).direction == "rtl"
      pill.shortAbove = short == whole ? pill.wholeAbove : { left: atStart ? left : right - width, right: atStart ? left + width : right, top: Math.max(top, bottom - (short.bottom - short.top)), bottom }
    })
    pills.forEach(({ message }) => message.classList.remove("up"))
  }
  cut.forEach(({ message }) => message.classList.remove("whole"))
  return pills
}

function choosePlaces(pills: Pill[]) {
  pills.forEach(pill => pill.place = fitsBelow(pill, pill.short) ? placeBelow(pill) : placeAbove(pill))
  pills.filter(isUp).forEach(pill => rowsOf(pill) ? moveRows(pill, pills) : stayBeside(pill, pills))
}

/** Only the whole text may have to be on the other side. */
function placeBelow(pill: Pill): Place {
  return fitsBelow(pill, pill.whole) ? "" : fitsAbove(pill, pill.wholeAbove!) ? "turn" : "room"
}

function placeAbove(pill: Pill): Place {
  return !fitsAbove(pill, pill.shortAbove!) ? "room" : fitsAbove(pill, pill.wholeAbove!) ? "up" : fitsBelow(pill, pill.whole) ? "up turn" : "room"
}

function isUp({ place }: Pill): boolean {
  return place == "up" || place == "up turn"
}

function isBelow({ place }: Pill): boolean {
  return !place || place == "turn"
}

function rowsOf({ message }: Pill): Element | null {
  return message.closest("formsey-table .rows")
}

/**
 * The cells of a table have no label and are close to each other: a message above its cell would hide the one of the row
 * before, which moves up as well. So the messages of a column are all on the same side. If that is not possible the last
 * one gets a line of its own.
 */
function moveRows(last: Pill, pills: Pill[]) {
  const rows = rowsOf(last), moved = [last], before = new Map<Pill, Place>()
  for (const { shortAbove } of moved) {
    for (const pill of pills.filter(pill => isBelow(pill) && overlap(shortAbove!, pill.short) && rowsOf(pill) === rows)) {
      before.set(pill, pill.place)
      pill.place = placeAbove(pill)
      if (pill.place == "room") {
        before.forEach((place, pill) => pill.place = place)
        last.place = "room"
        return
      }
      moved.push(pill)
    }
  }
}

/** A message above its control must neither hide the label nor the message of the field before. */
function stayBeside(pill: Pill, pills: Pill[]) {
  const { message, short } = pill, { top, bottom } = pill.shortAbove!, { left, right } = message.getBoundingClientRect()
  const label = message.parentElement!.querySelector(":scope>.lfl"), range = document.createRange()
  label && range.selectNodeContents(label)
  const line = { left, right, top, bottom }
  const taken = [...label ? range.getClientRects() : [], ...pills.filter(isBelow).map(({ short }) => short)].filter(bounds => overlap(line, bounds))
  const free = Math.floor(getComputedStyle(message).direction == "rtl" ?
    Math.min(right, ...taken.map(({ left }) => left - GAP)) - left :
    right - Math.max(left, ...taken.map(({ right }) => right + GAP)))
  const width = short.right - short.left, cut = short != pill.whole
  if (free < (cut ? Math.min(width, MIN_WIDTH) : width)) {
    pill.place = "room"
  } else if (free < width) {
    pill.beside = free
  }
}

function fitsBelow({ area }: Pill, { bottom }: Bounds): boolean {
  return bottom + MARGIN <= area.bottom
}

function fitsAbove({ area }: Pill, { top }: Bounds): boolean {
  return top >= area.top
}

function overlap(a: Bounds, b: Bounds): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
}

/** Every change of an attribute costs time, because the style of all elements around it depends on the messages. */
function removeClasses({ classList }: HTMLElement, ...names: string[]) {
  names.filter(name => classList.contains(name)).forEach(name => classList.remove(name))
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

function textOf(message: HTMLElement): HTMLElement {
  return message.firstElementChild as HTMLElement
}

/** Where the text is, without the movement with which it appears. */
function measure({ message, text }: Pill): Bounds {
  const box = message.getBoundingClientRect(), left = box.left + text.offsetLeft, top = box.top + text.offsetTop
  return { left, top, right: left + text.offsetWidth, bottom: top + text.offsetHeight }
}

/** The element around another one, also across shadow roots and slots. */
function parentOf(element: Element): Element | null {
  return element.assignedSlot ?? element.parentElement ?? ((element.getRootNode() as ShadowRoot).host || null)
}

function isPage(element: Element): boolean {
  return element === document.body || element === document.documentElement
}

function isScrolled(overflow: string): boolean {
  return overflow == "auto" || overflow == "scroll"
}

/** Panes with a size chosen by the user cut off what is too large. They can be opened like areas that are scrolled. */
function isPane(element: Element): boolean {
  return element.parentElement?.localName == "fs-splitter"
}

/** The scrolled areas and panes around the messages, except for the page. */
function scrollersOf(elements: Element[]): Set<HTMLElement> {
  const scrollers = new Set<HTMLElement>(), seen = new Set<Element>()
  for (const element of elements) {
    for (let parent = parentOf(element); parent && !isPage(parent) && !seen.has(parent); parent = parentOf(parent)) {
      seen.add(parent)
      const { overflowX, overflowY } = getComputedStyle(parent)
      // An area that has been opened is not scrolled for the moment
      if (isScrolled(overflowX) || isScrolled(overflowY) || isPane(parent) || parent.hasAttribute("data-open")) {
        scrollers.add(parent as HTMLElement)
      }
    }
  }
  return scrollers
}

/**
 * The area in which everything around an element can be seen, if necessary after scrolling. Elements that limit it are
 * added to `limits`. Fields have most of the elements around them in common, so what is known is kept in `areas`.
 */
function areaAround(element: Element, areas: Map<Element, Bounds>, limits: Set<Element>): Bounds {
  const parent = parentOf(element)
  if (!parent || isPage(parent)) {
    limits.add(element)
    return pageArea()
  }
  const { overflowX, overflowY, position, direction } = getComputedStyle(parent)
  const scrolled = isScrolled(overflowX) || isScrolled(overflowY)
  if (scrolled || parent.hasAttribute("data-open")) {
    // What is in it can grow without the element itself. Then an area that has been opened has to be scrolled again
    limits.add(parent)
    Array.from(parent.children).forEach(child => limits.add(child))
  }
  const known = areas.get(parent)
  if (known) {
    return known
  }
  let area: Bounds
  const { clientLeft, clientTop, clientWidth, clientHeight, scrollLeft, scrollTop, scrollWidth, scrollHeight } = parent
  const box = parent.getBoundingClientRect(), left = box.left + clientLeft, top = box.top + clientTop
  if (scrolled) {
    const start = left - scrollLeft + (direction == "rtl" ? clientWidth - scrollWidth : 0)
    area = { left: start, top: top - scrollTop, right: start + scrollWidth, bottom: top - scrollTop + scrollHeight }
  } else {
    // Dialogs and popups are not scrolled with the page
    area = { ...position == "fixed" ? { left: 0, top: 0, right: innerWidth, bottom: innerHeight } : areaAround(parent, areas, limits) }
    if (overflowX != "visible") {
      limits.add(parent)
      area.left = Math.max(area.left, left)
      area.right = Math.min(area.right, left + clientWidth)
    }
    if (overflowY != "visible") {
      limits.add(parent)
      area.top = Math.max(area.top, top)
      area.bottom = Math.min(area.bottom, top + clientHeight)
    }
  }
  areas.set(parent, area)
  return area
}

/** The part of the page that can be reached by scrolling. */
function pageArea(): Bounds {
  const { documentElement, body, scrollingElement } = document
  const fixed = [documentElement, body].some(element => ["hidden", "clip"].includes(getComputedStyle(element).overflowY))
  const { scrollTop, scrollHeight } = scrollingElement ?? documentElement
  return { left: 0, right: documentElement.clientWidth, top: fixed ? 0 : -scrollTop, bottom: fixed ? innerHeight : Math.max(scrollHeight, innerHeight) - scrollTop }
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
function fadeSoon() {
  requestAnimationFrame(fade)
}

/** The field the user is in must not be hidden by the message of another one. */
function fade() {
  const visible = displayed()
  const covers = visible.map(message => {
    const focused = focusedElement(message), field = focused?.closest(".lfw")
    if (!focused || isPage(focused) || message.parentElement!.contains(focused)) {
      return false
    }
    return overlap((field && !field.contains(message) ? field : focused).getBoundingClientRect(), textOf(message).getBoundingClientRect())
  })
  visible.forEach((message, i) => message.classList.contains("away") != covers[i] && message.classList.toggle("away"))
}

/** The messages are placed again if the size of a field, of its message or of anything around them changes. */
function observe(elements: Set<Element>) {
  messages.forEach(message => {
    const text = textOf(message)
    elements.add(text)
    placed.set(text, text.textContent)
  })
  observer ??= new ResizeObserver(entries => {
    // The same text gets larger while the user is in the field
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
