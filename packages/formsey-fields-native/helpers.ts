import { getFormatter, LayoutController, Option } from '@formsey/core';

/** The value of an option. Options without a value use their label. */
export function optionValue(option: Option): string {
  return option.value ?? option.label
}

/** The label of an option. Options without a label use their value. */
export function optionLabel(option: Option): string {
  return option.label ?? option.value
}

/** Whether the label of the option contains the text the user is looking for. */
export function optionMatches(option: Option, query: string | undefined): boolean {
  return !query || optionLabel(option).toLowerCase().includes(query.toLowerCase())
}

/** The styles of the current layout of a field, empty if there is no layout. */
export function boxStyles(controller: LayoutController | undefined) {
  const layout = controller?.layout
  const formatter = layout?.formatter ? getFormatter(layout.formatter) : undefined
  return {
    outer: formatter?.outerBoxStyle?.(layout) || "",
    inner: formatter?.innerBoxStyle?.(layout) || "",
    background: formatter?.backgroundStyle?.(layout) || "",
    elevation: formatter?.elevationStyle?.(layout) || ""
  }
}

/** The style of a popup: a slightly elevated box. */
export function popupStyle(): string {
  const layout = { formatter: "flex", elevation: 1, border: "soft" }
  const formatter = getFormatter("flex")
  return `${formatter?.outerBoxStyle?.(layout) || ""};${formatter?.innerBoxStyle?.(layout) || ""}`
}

/**
 * Moves the focus within a group of controls with the arrow keys. At the ends
 * the group dispatches `focusLeft` or `focusRight`, so that an enclosing
 * toolbar can go on.
 */
export function moveFocus(e: KeyboardEvent, controls: HTMLElement[], vertical = false) {
  const step = e.key == "ArrowLeft" || (vertical && e.key == "ArrowUp") ? -1 : e.key == "ArrowRight" || (vertical && e.key == "ArrowDown") ? 1 : 0
  if (step == 0 || e.ctrlKey || e.altKey || e.metaKey) {
    return
  }
  const enabled = controls.filter(control => !(<HTMLButtonElement>control).disabled)
  const next = enabled[enabled.indexOf(e.target as HTMLElement) + step]
  if (next) {
    e.preventDefault()
    e.stopPropagation()
    next.focus()
  } else {
    e.target?.dispatchEvent(new CustomEvent(step < 0 ? "focusLeft" : "focusRight", { bubbles: true, composed: true }))
  }
}

/** A size without a unit is meant in pixels. */
export function cssSize(size: string): string {
  return /^[\d.]+$/.test(size) ? size + "px" : size
}

/** The style that aligns a block within its field. */
export function alignStyle(align: string | undefined): string {
  return align == "center" ? "margin:0 auto" : align == "right" ? "margin-left:auto" : ""
}

/** Hours, minutes and seconds of a text like "01:30:00". Missing or invalid parts are undefined. */
export function parseDuration(text: string | undefined): (number | undefined)[] {
  const parts = typeof text == "string" ? text.split(":") : []
  return [0, 1, 2].map(i => parseNumber(parts[i] ?? ""))
}

/** The text for hours, minutes and seconds, e.g. "01:30:00". */
export function formatDuration(parts: (number | undefined)[]): string {
  return parts.map(part => String(part ?? 0).padStart(2, "0")).join(":")
}

/** The number a text stands for, undefined if there is none. */
export function parseNumber(text: string): number | undefined {
  return text === "" || isNaN(+text) ? undefined : +text
}
