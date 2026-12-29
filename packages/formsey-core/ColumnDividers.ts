import { html, ReactiveControllerHost, TemplateResult } from "lit";
import type { AreasLayout, ColumnsLayout, Layout } from "./Layouts";
import { translate } from "./Registry";

/** A column does not get narrower than this, in pixels. */
const MIN_WIDTH = 64
/** How far an arrow key moves a divider, in pixels. */
const STEP = 16

/**
 * Lets the user change the width of the columns of a layout with
 * `resizable: true`, by dragging the space between them or with the arrow keys.
 * A double click brings back the widths of the layout.
 *
 * Only the style of the grid changes, so the fields keep their state, also when
 * another size of the form has a layout without dividers.
 */
export class ColumnDividers {
  /** The widths the user has chosen for the columns of a layout, relative to each other. */
  private readonly widths = new Map<string, number[]>()
  private drag: { index: number, start: number, sizes: number[] } | undefined

  /** @param grid - the element with the columns */
  constructor(private readonly host: ReactiveControllerHost, private readonly grid: () => HTMLElement | null) { }

  /** The layout with the widths the user has chosen. */
  apply(layout: Layout | undefined): Layout | undefined {
    const widths = isResizable(layout) ? this.widths.get(keyOf(layout)) : undefined
    return widths ? { ...layout, columns: (layout as ColumnsLayout).columns.map((column: any, i: number) => typeof column == "number" ? widths[i] : { ...column, width: widths[i] }) } as Layout : layout
  }

  /** The dividers, to be placed within the grid. */
  render(layout: Layout | undefined): TemplateResult[] {
    if (!isResizable(layout)) {
      return []
    }
    const key = keyOf(layout)
    const widths = this.widths.get(key) || layout.columns.map((column: any) => Number(column.width ?? column) || 1)
    const gap = layout.gaps == "wide" ? "var(--formsey-space-wide, 16px)" : layout.gaps == "none" ? "0px" : "var(--formsey-space-narrow, 8px)"
    return widths.slice(1).flatMap((width: number, i: number) => rowsBetween(layout, i).map(rows => html`<div class="fdv" role="separator" tabindex="0" aria-orientation="vertical" aria-label=${translate("formsey.resizeColumns")} aria-valuenow=${Math.round(widths[i] * 100 / (widths[i] + width))} style="grid-column:${i + 1}/${i + 2};${rows}left:calc(100% + ${gap} / 2)" @pointerdown=${(e: PointerEvent) => this.dragStart(e, i)} @pointermove=${(e: PointerEvent) => this.dragMove(e, key)} @pointerup=${this.dragEnd} @pointercancel=${this.dragEnd} @keydown=${(e: KeyboardEvent) => this.moveKey(e, i, key)} @dblclick=${(e: Event) => this.reset(e, key)}></div>`))
  }

  /** The current widths in pixels. */
  private measure(): number[] {
    const grid = this.grid()
    return grid ? getComputedStyle(grid).gridTemplateColumns.split(" ").map(parseFloat) : []
  }

  /** Moves the divider after a column. Only the two columns next to it change. */
  private move(key: string, index: number, sizes: number[], distance: number) {
    const before = sizes[index], after = sizes[index + 1]
    const least = Math.max(Math.min(MIN_WIDTH, before) - before, -before)
    const most = Math.min(after - Math.min(MIN_WIDTH, after), after)
    const change = Math.min(Math.max(distance, least), most)
    this.widths.set(key, sizes.map((size, i) => i == index ? size + change : i == index + 1 ? size - change : size))
    this.host.requestUpdate()
  }

  private dragStart(e: PointerEvent, index: number) {
    const sizes = this.measure()
    if (e.button != 0 || this.drag || sizes.length < 2) {
      return
    }
    // Neither text is selected nor an element around the form dragged
    e.preventDefault()
    e.stopPropagation()
    const divider = e.currentTarget as HTMLElement
    divider.focus()
    divider.setPointerCapture(e.pointerId)
    this.drag = { index, start: e.clientX, sizes }
  }

  private dragMove(e: PointerEvent, key: string) {
    if (this.drag) {
      this.move(key, this.drag.index, this.drag.sizes, e.clientX - this.drag.start)
    }
  }

  private dragEnd = () => {
    this.drag = undefined
  }

  private moveKey(e: KeyboardEvent, index: number, key: string) {
    const step = e.key == "ArrowLeft" ? -STEP : e.key == "ArrowRight" ? STEP : 0
    if (step != 0 && !e.ctrlKey && !e.altKey && !e.metaKey) {
      e.preventDefault()
      e.stopPropagation()
      this.move(key, index, this.measure(), step)
    }
  }

  private reset(e: Event, key: string) {
    e.stopPropagation()
    this.widths.delete(key)
    this.host.requestUpdate()
  }
}

function isResizable(layout: Layout | undefined): layout is ColumnsLayout | AreasLayout {
  const { resizable, columns } = (layout || {}) as Partial<ColumnsLayout>
  return !!resizable && Array.isArray(columns) && columns.length > 1
}

/**
 * The styles that place the dividers after a column: one for all rows, or with
 * areas one for each group of rows without a field across both columns.
 */
function rowsBetween(layout: ColumnsLayout | AreasLayout, index: number): string[] {
  const { areas } = layout as AreasLayout
  if (!areas?.length) {
    return [""]
  }
  const groups: number[][] = []
  areas.forEach((row, i) => {
    const names = row.trim().split(/\s+/)
    if (names[index] == "." || names[index] != names[index + 1]) {
      const last = groups[groups.length - 1]
      last?.[1] == i ? last[1]++ : groups.push([i, i + 1])
    }
  })
  // The area of a grid is without its padding
  return groups.map(([start, end]) => `grid-row:${start + 1}/${end + 1};padding-block:0;`)
}

function keyOf(layout: ColumnsLayout | AreasLayout): string {
  return JSON.stringify(layout.columns)
}
