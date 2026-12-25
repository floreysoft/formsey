import { customField, getIcon, MenuItem, Option, resolveIcon } from '@formsey/core';
import { css, html, LitElement, TemplateResult } from "lit";
import { ifDefined } from 'lit/directives/if-defined.js';
import { renderOptions, Typeahead } from './helpers';
import { PopupController, pressedRecently, shadowRoots } from './Popup';

export interface MenuOptions {
  /** Name for screen readers. By default the text of the element the menu belongs to. */
  label?: string
  /**
   * The menu is added to this element: it takes over its colors and fonts, and a modal dialog has to contain it.
   * By default the parent of the element the menu belongs to. For a position the modal dialog around the target of the
   * event or the focus, otherwise the body of the page.
   */
  container?: ParentNode
}

/** There is only one open menu. */
let current: Menu | undefined

/** The element with the focus, also within shadow roots. */
function focusedElement(): HTMLElement | undefined {
  let element = document.activeElement
  while (element?.shadowRoot?.activeElement) {
    element = element.shadowRoot.activeElement
  }
  return element && element !== document.body ? element as HTMLElement : undefined
}

/** The modal dialog around an element. Everything outside of it cannot be used. */
function dialogAround(node: EventTarget | null | undefined): Element | undefined {
  return node instanceof Element ? [node, ...shadowRoots(node).map(root => root.host)].map(element => element.closest(":modal")).find(dialog => dialog) ?? undefined : undefined
}

/**
 * Opens a menu next to an element or at a position, e.g. the one of a
 * `contextmenu` event. Resolves to the chosen item, or to undefined if the user
 * closes the menu. Another call for the same element closes its menu. The items
 * are read when the menu opens, later changes of them have no effect.
 *
 * ```ts
 * element.addEventListener("contextmenu", async e => {
 *   e.preventDefault()
 *   const item = await openMenu([{ name: "copy", text: "Copy" }, { name: "remove", text: "Remove" }], e)
 * })
 * ```
 */
export function openMenu(items: MenuItem[] | (() => MenuItem[]), at: Element | { x: number, y: number }, { label, container }: MenuOptions = {}): Promise<MenuItem | undefined> {
  const again = at instanceof Element && current?.anchor === at
  current?.close(again)
  const all = again ? [] : typeof items == "function" ? items() : items
  // Without lines that do not separate anything, because the application has left out some items
  const shown = all.filter(({ separator }, i) => !separator || i > 0 && !all[i - 1].separator && all.slice(i).some(item => !item.separator))
  if (!shown.length) {
    return Promise.resolve(undefined)
  }
  return new Promise(resolve => {
    const menu = document.createElement("formsey-menu") as Menu
    menu.items = shown
    if (at instanceof Element) {
      menu.anchor = at as HTMLElement
      menu.label = label ?? (at.getAttribute("aria-label") || at.textContent?.trim())
    } else {
      menu.point = { x: at.x, y: at.y }
      menu.label = label
    }
    menu.chosen = resolve;
    (container ?? (at instanceof Element ? at.parentNode : dialogAround(at instanceof Event ? at.composedPath()[0] ?? at.target : focusedElement())) ?? document.body).append(menu)
  })
}

/** `<formsey-menu>`: the popup of {@link openMenu}. */
@customField("formsey-menu")
export class Menu extends LitElement {
  items: MenuItem[] = []
  label: string | undefined
  anchor: HTMLElement | undefined
  point: { x: number, y: number } | undefined
  chosen: (item: MenuItem | undefined) => void = () => { }

  private readonly typeahead = new Typeahead()
  /** Gets the focus back. */
  private previous: HTMLElement | undefined

  constructor() {
    super()
    new PopupController(this, {
      isOpen: () => current === this,
      popup: () => this.box,
      anchor: () => this.anchor,
      point: () => this.point,
      close: restoreFocus => this.close(restoreFocus)
    });
    // Nothing around the menu reacts to them, e.g. an entry that can be dragged. The controller has seen them before
    ["pointerdown", "mousedown", "touchstart", "click", "dblclick", "contextmenu"].forEach(type => this.addEventListener(type, e => e.stopPropagation(), { passive: true }))
  }

  static styles = css`
    :host {
      display: contents;
    }
    .menu {
      position: fixed;
      inset: auto;
      margin: 0;
      padding: calc(var(--formsey-space-narrow, 8px) / 2) 0;
      box-sizing: border-box;
      max-width: min(24em, 100vw);
      overflow: auto;
      overscroll-behavior: contain;
      flex-direction: column;
      font: var(--formsey-font, inherit);
      text-align: start;
      text-transform: none;
      white-space: normal;
      cursor: default;
      user-select: none;
      -webkit-user-select: none;
      color: var(--formsey-color, CanvasText);
      background: var(--formsey-background, Canvas);
      border: 1px solid var(--formsey-border, #80808099);
      border-radius: var(--formsey-border-radius, 4px);
      box-shadow: var(--formsey-elevation-2-shadow, 0 3px 6px #00000029, 0 3px 6px #0000003b);
      outline: none;
    }
    .menu:popover-open {
      display: flex;
    }
    button {
      all: unset;
      display: flex;
      flex-shrink: 0;
      align-items: center;
      gap: var(--formsey-space-narrow, 8px);
      box-sizing: border-box;
      min-height: var(--formsey-input-height, 2em);
      padding: 2px var(--formsey-space-wide, 16px) 2px var(--formsey-space-narrow, 8px);
      cursor: pointer;
    }
    button:focus {
      background: color-mix(in srgb, currentColor 10%, transparent);
    }
    button:focus-visible {
      outline: 2px solid var(--formsey-border-focus, var(--formsey-accent-color, #1d4ed8));
      outline-offset: -2px;
    }
    button[aria-disabled] {
      opacity: 0.5;
      cursor: default;
    }
    .mark {
      flex-shrink: 0;
      display: flex;
      width: 1.25em;
    }
    .mark > * {
      width: 1.25em;
      height: 1.25em;
    }
    .mark > svg {
      fill: currentColor;
    }
    .text {
      flex: 1;
      min-width: 0;
      padding-inline-start: calc(var(--formsey-space-narrow, 8px) / 2);
      overflow-wrap: anywhere;
    }
    .shortcut {
      box-sizing: border-box;
      max-width: 14em;
      overflow: hidden;
      margin-inline-start: var(--formsey-space-wide, 16px);
      font-size: smaller;
      white-space: nowrap;
      text-overflow: ellipsis;
      color: color-mix(in srgb, currentColor 80%, transparent);
    }
    .og {
      display: flex;
      flex-direction: column;
      flex-shrink: 0;
    }
    .oh {
      padding: var(--formsey-space-narrow, 8px) calc(var(--formsey-space-narrow, 8px) * 1.5) calc(var(--formsey-space-narrow, 8px) / 2);
      font-size: smaller;
      font-weight: bold;
    }
    hr {
      flex-shrink: 0;
      width: 100%;
      margin: calc(var(--formsey-space-narrow, 8px) / 2) 0;
      border: 0;
      border-top: 1px solid var(--formsey-border, #80808099);
    }
    @media (pointer: coarse) {
      .menu {
        font: var(--formsey-font-coarse, inherit);
      }
      button {
        min-height: 2.75em;
      }
    }
  `

  private get box(): HTMLElement | null {
    return this.renderRoot.querySelector<HTMLElement>(".menu")
  }

  private get buttons(): HTMLElement[] {
    return [...this.renderRoot.querySelectorAll<HTMLElement>("button")]
  }

  connectedCallback() {
    this.previous = focusedElement() ?? this.anchor
    current = this
    super.connectedCallback()
  }

  render() {
    // All texts start at the same place, also if only some items have a mark or an icon
    const marks = this.items.some(item => item.checked !== undefined), icons = this.items.some(item => item.icon)
    return html`<div class="menu" role="menu" popover="manual" tabindex="-1" aria-label=${ifDefined(this.label || undefined)} @keydown=${this.keyDown} @contextmenu=${(e: Event) => e.preventDefault()}>${renderOptions(this.items, "menu", item => this.renderItem(item, marks, icons))}</div>`
  }

  private renderItem(item: MenuItem, marks: boolean, icons: boolean): TemplateResult {
    const { text, icon, checked, disabled, shortcut, tooltip } = item
    return item.separator ? html`<hr>` : html`<button type="button" role=${checked === undefined ? "menuitem" : "menuitemcheckbox"} tabindex="-1" aria-checked=${ifDefined(checked === undefined ? undefined : checked ? "true" : "false")} aria-disabled=${ifDefined(disabled ? "true" : undefined)} title=${ifDefined(tooltip)} @click=${() => this.choose(item)} @pointermove=${this.pointed}>${marks ? html`<span class="mark">${checked ? getIcon("Checkmark") : undefined}</span>` : undefined}${icons ? html`<span class="mark">${resolveIcon(icon)}</span>` : undefined}<span class="text">${text}</span>${shortcut ? html`<span class="shortcut">${shortcut}</span>` : undefined}</button>`
  }

  protected firstUpdated() {
    // Only who uses the keyboard starts with the first item
    (pressedRecently() ? this.box : this.buttons[0])?.focus({ preventScroll: true })
  }

  /** Closes the menu. Without an item nothing has been chosen. */
  close(restoreFocus: boolean, item?: MenuItem) {
    if (current === this) {
      current = undefined
      if (restoreFocus) {
        // The page stays where the user is working
        this.previous?.focus({ preventScroll: true })
      }
      this.remove()
      this.chosen(item)
    }
  }

  private choose(item: MenuItem) {
    if (!item.disabled) {
      this.close(true, item)
    }
  }

  /** The keyboard goes on where the mouse is. */
  private pointed(e: PointerEvent) {
    const button = e.currentTarget as HTMLElement
    if (e.pointerType == "mouse" && !button.matches(":focus")) {
      button.focus({ preventScroll: true })
    }
  }

  private keyDown(e: KeyboardEvent) {
    if (e.key == "Escape") {
      // Closes the menu, see PopupController
      return
    }
    // Nothing around the menu reacts to its keys, e.g. a dialog to Enter
    e.stopPropagation()
    const { buttons } = this, index = buttons.indexOf(e.target as HTMLElement), last = buttons.length - 1
    let next: number | undefined
    switch (e.key) {
      case "Tab":
        // Goes on from where the focus has been before
        this.close(true)
        return
      case "ArrowDown":
        next = index == last ? 0 : index + 1
        break;
      case "ArrowUp":
        next = index > 0 ? index - 1 : last
        break;
      case "Home":
        next = 0
        break;
      case "End":
        next = last
        break;
      default:
        next = this.typeahead.find(e, this.items.filter(item => !item.separator).map(({ text = "" }) => ({ label: text }) as Option), index)
    }
    if (next !== undefined) {
      e.preventDefault()
      buttons[next]?.focus()
    } else if (e.repeat) {
      // Whoever keeps the key pressed that has opened the menu does not choose an item
      e.preventDefault()
    }
  }
}
