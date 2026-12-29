import type { ReactiveController, ReactiveControllerHost } from "lit";

/** What is higher than this many pixels has several lines, no matter what the field says. */
const SINGLE_LINE = 72

/** All containers that are part of the page. */
const connected = new Set<RowAlignment>()
/** The containers to be measured before the next frame is painted. */
const pending = new Set<RowAlignment>()
/** The containers by their observed element. */
const grids = new Map<Element, RowAlignment>()
let observer: ResizeObserver | undefined

/** A field in a row. `shift` is the space above it that aligns it, `top` the distance to its input without this space. */
interface Item {
  wrapper: HTMLElement
  /** The layout has placed the field in the middle of the row: `top` is the distance from there. */
  centered: boolean
  shift: number
  top: number
  height: number
  /** Only the first line of the input counts. */
  multiline: boolean
}

/**
 * Reactive controller that aligns the fields next to each other by their inputs, no matter whether they have a label,
 * how many lines it has and what else is above the input.
 *
 * A field tells with `alignmentElement` what its input is. The fields whose input starts higher than the one of their
 * neighbours get a space above them. The space is measured, because the components of the libraries have labels of their
 * own. Fields the layout has placed at the bottom of a row stay there.
 */
export class RowAlignment implements ReactiveController {
  private observed: HTMLElement | undefined
  private width: number | undefined

  /** @param grid - the element with the wrappers of the fields */
  constructor(private readonly host: ReactiveControllerHost, private readonly grid: () => HTMLElement | null) { }

  hostConnected() {
    if (!connected.size) {
      document.fonts?.addEventListener("loadingdone", alignAll)
    }
    connected.add(this)
    this.host.requestUpdate()
  }

  hostDisconnected() {
    connected.delete(this)
    pending.delete(this)
    if (!connected.size) {
      document.fonts?.removeEventListener("loadingdone", alignAll)
    }
    this.observe(undefined)
  }

  hostUpdated() {
    const grid = this.grid() ?? undefined
    if (grid !== this.observed) {
      this.observe(grid)
      // The first layout may be rendered so late that the next frame is the first one with the fields
      Promise.all([...grid?.children ?? []].map(wrapper => (wrapper.firstElementChild as any)?.updateComplete)).then(() => align([this]))
    }
    schedule(this)
  }

  /** Another width can change the number of lines of a label. */
  resized(width: number) {
    if (width !== this.width) {
      this.width = width
      schedule(this)
    }
  }

  /** Reads the rows of the grid. Nothing is changed yet, so that the browser computes the layout of a page only once. */
  measure(): Item[][] {
    const grid = this.observed
    const wrappers = [...grid?.children ?? []].filter(child => child.classList.contains("fff")) as HTMLElement[]
    if (!grid || wrappers.length < 2) {
      return []
    }
    const { display, flexDirection, alignItems } = getComputedStyle(grid)
    if (display == "flex" && flexDirection.startsWith("column")) {
      return []
    }
    const rows: { centered: boolean, position: number, items: Item[] }[] = []
    for (const wrapper of wrappers) {
      const own = getComputedStyle(wrapper).alignSelf
      const placed = own == "auto" ? alignItems : own
      const centered = placed.endsWith("center")
      // Browsers have several names for the start, e.g. "flex-start"
      if (!centered && !/^normal$|^stretch$|start$/.test(placed)) {
        continue
      }
      const box = wrapper.getBoundingClientRect()
      const field = wrapper.firstElementChild as any
      const input = field?.alignmentElement?.getBoundingClientRect() as DOMRect | undefined
      if (input?.height) {
        const shift = parseFloat(wrapper.style.paddingTop) || 0
        const item = { wrapper, shift, centered, top: input.top - box.top - shift - (centered ? (box.height - shift) / 2 : 0), height: input.height, multiline: !!field.constructor.multiline || input.height > SINGLE_LINE }
        const position = centered ? box.top + box.height / 2 : box.top
        const row = rows.find(row => row.centered == centered && Math.abs(row.position - position) < 1)
        row ? row.items.push(item) : rows.push({ centered, position, items: [item] })
      }
    }
    return rows.map(row => row.items)
  }

  private observe(grid: HTMLElement | undefined) {
    if (this.observed) {
      observer?.unobserve(this.observed)
      grids.delete(this.observed)
    }
    this.observed = grid
    this.width = undefined
    if (grid) {
      grids.set(grid, this)
      observer ??= new ResizeObserver(entries => entries.forEach(({ target, contentRect }) => grids.get(target)?.resized(contentRect.width)))
      observer.observe(grid)
    }
  }
}

function schedule(alignment: RowAlignment) {
  if (!pending.size) {
    requestAnimationFrame(() => {
      const alignments = [...pending]
      pending.clear()
      align(alignments)
    })
  }
  pending.add(alignment)
}

function alignAll() {
  connected.forEach(schedule)
}

function align(alignments: RowAlignment[]) {
  for (const items of alignments.flatMap(alignment => alignment.measure())) {
    // The first line of a text area is next to an input, two text areas start at the same height
    const line = Math.max(0, ...items.filter(item => !item.multiline).map(item => item.height))
    const middles = items.map(({ top, height, multiline, centered }) => top + (multiline && !centered ? Math.min(height, line) : height) / 2)
    const lowest = Math.max(...middles)
    items.forEach(({ wrapper, shift, centered }, i) => {
      // Half of the space above a centered field moves it up again
      const space = (lowest - middles[i]) * (centered ? 2 : 1)
      if (Math.abs(space - shift) >= .5) {
        wrapper.style.paddingTop = space >= .5 ? `${Math.round(space * 100) / 100}px` : ""
      }
    })
  }
}
