import { ReactiveController } from "lit";
import type { Field } from "./Field";
import type { LayoutFieldDefinition } from "./FieldDefinitions";
import { DEFAULT_BREAKPOINTS, Layout, ResponsiveLayout, SUPPORTED_BREAKPOINTS } from "./Layouts";

/** What connected controllers do with the width of their elements. Returns true if something is rendered at once. */
const observed = new Map<(width: number) => boolean, Element>()
let observer: ResizeObserver | undefined

/**
 * All controllers share an observer. The first layout is rendered at once, so that nobody sees the form without it.
 * This changes the height of the elements around it, which the observer would report as an error ("ResizeObserver
 * loop"). That is why it does not look at those before the next frame.
 */
function getObserver(): ResizeObserver {
  return observer ??= new ResizeObserver(entries => {
    const widths = new Map(entries.map(({ target, contentRect }) => [target, contentRect.width]))
    let rendered = false
    observed.forEach((element, resized) => {
      const width = widths.get(element)
      rendered = width !== undefined && resized(width) || rendered
    })
    if (rendered) {
      getObserver().disconnect()
      requestAnimationFrame(() => observed.forEach(element => getObserver().observe(element)))
    }
  })
}

/**
 * Reactive controller that makes a field responsive.
 *
 * It observes the width of the host element, maps it to a size ("xs" to "xl")
 * using the breakpoints of the definition and exposes the matching layout as
 * {@link LayoutController.layout}. The host is re-rendered whenever the size
 * changes.
 */
export class LayoutController implements ReactiveController {
  /** The layout to use for the current width of the host. */
  public layout: Layout | undefined

  private host: Field<LayoutFieldDefinition, any>
  private size: string | undefined
  private element: HTMLElement | undefined

  constructor(host: Field<LayoutFieldDefinition, any>, element?: HTMLElement) {
    this.host = host
    this.element = element
    this.updateLayout(host.definition?.layout)
  }

  hostConnected() {
    const element = this.element || this.host
    observed.set(this.resized, element)
    getObserver().observe(element)
  }

  hostDisconnected() {
    observed.delete(this.resized)
    getObserver().unobserve(this.element || this.host)
  }

  private readonly resized = (width: number): boolean => {
    if (this.size === undefined) {
      this.resize(width)
      return true
    }
    // For the same reason other changes have to wait
    requestAnimationFrame(() => this.resize(width))
    return false
  }

  hostUpdate() {
    this.updateLayout(this.host.definition?.layout)
  }

  /**
   * Selects the layout for the current size: the layout defined for that size
   * or, if there is none, the layout of the closest smaller size.
   */
  updateLayout(layout?: ResponsiveLayout) {
    this.layout = undefined
    let sizeFound = false
    for (let size of SUPPORTED_BREAKPOINTS) {
      sizeFound = (size == this.size || sizeFound)
      this.layout = size && (<any>layout)?.[size] || this.layout
      if (this.layout && sizeFound) {
        break
      }
    }
  }

  /** Determines the size for the available width and updates the host if it changed. */
  protected resize(availableWidth: number) {
    // If available with larger than larges breakpoint, default to the largest
    let detectedSize = SUPPORTED_BREAKPOINTS[SUPPORTED_BREAKPOINTS.length - 1]
    for (let size of SUPPORTED_BREAKPOINTS) {
      let breakpoint = (<any>this.host.definition?.layout?.breakpoints)?.[size]
      if (typeof breakpoint === "undefined") {
        breakpoint = (<any>DEFAULT_BREAKPOINTS)[size]
      }
      if (breakpoint > availableWidth) {
        detectedSize = size
        break
      }
    }
    if (this.size != detectedSize) {
      this.size = detectedSize
      this.sizeChanged(this.host, this.size)
      this.updateLayout(this.host.definition?.layout)
      this.host.requestUpdate()
    }
  }

  /** Hook for subclasses, called when the host crosses a breakpoint. */
  protected sizeChanged(host: Field<LayoutFieldDefinition, any>, size: string) { }
}