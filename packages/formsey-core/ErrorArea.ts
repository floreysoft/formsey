/** Where the messages of errors can be seen, see ErrorPlacement.ts and ErrorTip.ts. */
export interface Bounds { left: number, top: number, right: number, bottom: number }

export function overlap(a: Bounds, b: Bounds): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
}

/** How far a message has to be moved to stay in its area. Then it ends where its field ends, if there is enough room. */
export function shiftInto(area: Bounds, field: Bounds, { left, right }: Bounds): number {
  return right > area.right ? Math.max(area.left - left, Math.min(area.right, field.right) - right) :
    left < area.left ? Math.min(area.right - right, Math.max(area.left, field.left) - left) : 0
}

/** The element with the text of a message. */
export function textOf(message: HTMLElement): HTMLElement {
  return message.firstElementChild as HTMLElement
}

/** The element around another one, also across shadow roots and slots. */
export function parentOf(element: Element): Element | null {
  return element.assignedSlot ?? element.parentElement ?? ((element.getRootNode() as ShadowRoot).host || null)
}

export function isPage(element: Element): boolean {
  return element === document.body || element === document.documentElement
}

function isScrolled(overflow: string): boolean {
  return overflow == "auto" || overflow == "scroll"
}

/** Panes with a size chosen by the user cut off what is too large. They can be opened like areas that are scrolled. */
function isPane(element: Element): boolean {
  return element.parentElement?.localName == "fs-splitter"
}

/** The scrolled areas and panes around the elements, except for the page. */
export function scrollersOf(elements: Element[]): Set<HTMLElement> {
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

/** Takes away the parts of an area that are cut off by an element around it. */
function clip(area: Bounds, element: Element, { overflowX, overflowY }: CSSStyleDeclaration) {
  const { clientLeft, clientTop, clientWidth, clientHeight } = element, box = element.getBoundingClientRect()
  if (overflowX != "visible") {
    area.left = Math.max(area.left, box.left + clientLeft)
    area.right = Math.min(area.right, box.left + clientLeft + clientWidth)
  }
  if (overflowY != "visible") {
    area.top = Math.max(area.top, box.top + clientTop)
    area.bottom = Math.min(area.bottom, box.top + clientTop + clientHeight)
  }
}

/** The area in which everything around an element can be seen at the moment. */
export function visibleArea(element: Element): Bounds {
  const area = { left: 0, top: 0, right: document.documentElement.clientWidth, bottom: innerHeight }
  for (let parent = parentOf(element); parent && !isPage(parent); parent = parentOf(parent)) {
    const style = getComputedStyle(parent)
    clip(area, parent, style)
    if (style.position == "fixed") {
      break
    }
  }
  return area
}

/**
 * The area in which everything around an element can be seen, if necessary after scrolling. Elements that limit it are
 * added to `limits`. Fields have most of the elements around them in common, so what is known is kept in `areas`.
 */
export function areaAround(element: Element, areas: Map<Element, Bounds>, limits: Set<Element>): Bounds {
  const parent = parentOf(element)
  if (!parent || isPage(parent)) {
    limits.add(element)
    return pageArea()
  }
  const style = getComputedStyle(parent), { overflowX, overflowY, position, direction } = style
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
  if (scrolled) {
    const { clientLeft, clientTop, clientWidth, scrollLeft, scrollTop, scrollWidth, scrollHeight } = parent, box = parent.getBoundingClientRect()
    const left = box.left + clientLeft - scrollLeft + (direction == "rtl" ? clientWidth - scrollWidth : 0), top = box.top + clientTop - scrollTop
    area = { left, top, right: left + scrollWidth, bottom: top + scrollHeight }
  } else {
    // Dialogs and popups are not scrolled with the page
    area = { ...position == "fixed" ? { left: 0, top: 0, right: innerWidth, bottom: innerHeight } : areaAround(parent, areas, limits) }
    if (overflowX != "visible" || overflowY != "visible") {
      limits.add(parent)
      clip(area, parent, style)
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
