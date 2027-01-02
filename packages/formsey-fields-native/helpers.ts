import { getFormatter, LayoutController, ListFieldDefinition, Option, Resources } from '@formsey/core';
import { html, TemplateResult } from "lit";

/** The arrow of controls that open something. */
export const ICON_EXPAND = html`<svg class="chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 5.5l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.5"></path></svg>`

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

/** Finds options by the first letters of their labels while the user types, like the lists of the browser. */
export class Typeahead {
  private text = ""
  private time = 0

  /** The index of the option for a key, -1 if there is none, undefined if the key does not belong to a text. */
  find({ key, ctrlKey, altKey, metaKey, timeStamp }: KeyboardEvent, options: Option[], current: number): number | undefined {
    const text = timeStamp - this.time < 1000 ? this.text : ""
    if ([...key].length != 1 || ctrlKey || altKey || metaKey || key == " " && !text) {
      return undefined
    }
    this.time = timeStamp
    this.text = text + key.toLowerCase()
    // The same letter again goes on to the next option with it
    const repeated = [...this.text].every(letter => letter == this.text[0])
    const query = repeated ? this.text[0] : this.text
    const start = Math.max(current + (repeated ? 1 : 0), 0)
    const indexes = options.map((_, i) => (start + i) % options.length)
    return indexes.find(i => optionLabel(options[i]).toLowerCase().startsWith(query)) ?? -1
  }
}

/** Renders the options of a listbox or the items of a menu. Neighbouring ones with the same `group` get a common heading. */
export function renderOptions<T extends { group?: string }>(options: T[], id: string, render: (option: T, index: number) => TemplateResult): TemplateResult[] {
  const groups: { name?: string, start: number, options: T[] }[] = []
  options.forEach((option, i) => {
    const last = groups[groups.length - 1]
    last && last.name === option.group ? last.options.push(option) : groups.push({ name: option.group, start: i, options: [option] })
  })
  return groups.flatMap(({ name, start, options }) => {
    const content = options.map((option, i) => render(option, start + i))
    const headingId = `${id}-group-${start}`
    return name ? [html`<div class="og" role="group" aria-labelledby=${headingId}><div class="oh" role="presentation" id=${headingId}>${name}</div>${content}</div>`] : content
  })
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

/** Starts a transition, unless the user prefers reduced motion. */
export function transition(element: Element, keyframes: Keyframe[]): Animation | undefined {
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return element.animate(keyframes, { duration: 220, easing: "cubic-bezier(0.2, 0, 0, 1)" })
  }
}

/** Changes the height of an element smoothly after its content has changed. `from` is the height before. */
export function resize(element: HTMLElement, from: number) {
  element.getAnimations().filter(animation => animation.id == "resize").forEach(animation => animation.cancel())
  const keyframes = () => {
    const same = { boxSizing: "border-box", clipPath: "inset(0 -1em)" }
    return [{ height: `${from}px`, ...same }, { height: `${element.offsetHeight}px`, ...same }]
  }
  if (Math.abs(from - element.offsetHeight) > 1) {
    const animation = transition(element, keyframes())
    if (animation) {
      animation.id = "resize"
      // What is in a section keeps its size meanwhile, see styles.ts
      element.toggleAttribute("resizing", true)
      const done = () => {
        if (!element.getAnimations().some(({ id, playState }) => id == "resize" && playState != "finished")) element.removeAttribute("resizing")
      }
      animation.finished.then(done, done)
      followHeight(animation, keyframes)
    }
  }
}

/** Nested fields get their final layout after the first frame: measures the height again while an animation starts. */
export function followHeight(animation: Animation, keyframes: () => Keyframe[], frames = 3) {
  requestAnimationFrame(() => {
    if (animation.playState == "running") {
      const effect = animation.effect as KeyframeEffect
      effect.setKeyframes([])
      effect.setKeyframes(keyframes())
      if (frames > 1) {
        followHeight(animation, keyframes, frames - 1)
      }
    }
  })
}

/** Fades in an element that replaces another one or has been added. */
export function appear(element: Element | null | undefined) {
  if (element) {
    transition(element, [{ opacity: 0 }, { opacity: 1 }])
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

/** The style for the color of a record, undefined if it is not a color. A record must not set any other style. */
export function colorStyle(color: unknown): string | undefined {
  return typeof color == "string" && CSS.supports("color", color) ? `color:${color}` : undefined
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

/**
 * Whether the simple dropdown of a component library can show everything. It has no search and no place for icons, groups
 * and descriptions, cannot load options and would hide a value that is not among them.
 */
export function isPlain({ definition, value }: Resources<ListFieldDefinition, any>): boolean {
  const { options = [], source, searchThreshold, multiselect } = definition || {} as ListFieldDefinition
  return !multiselect && !source && !(searchThreshold !== undefined && options.length >= searchThreshold) &&
    !options.some(option => option.icon || option.group || option.description) &&
    (value === undefined || value === null || value === "" || options.some(option => optionValue(option) === value))
}
