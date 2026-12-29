// The side effect import registers <fs-ace>. The named import below is only
// used as a type and is therefore removed by the compiler.
import '@floreysoft/ace';
import type { Ace } from '@floreysoft/ace';
import { customField, getIcon, getLibrary, InputFieldDefinition, LabeledField, translate } from '@formsey/core';
import { html, TemplateResult } from "lit";
import { property, query, state } from "lit/decorators.js";
import { ifDefined } from 'lit/directives/if-defined.js';
import { styleMap } from 'lit/directives/style-map.js';

export interface SourceCodeFieldDefinition extends InputFieldDefinition {
  /** Ace theme. The default takes its colors from the theme of the form. */
  theme?: string
  /** Language mode of Ace, e.g. "json". */
  mode?: string
  /** Show line numbers. */
  gutter?: boolean
  /** Height in pixels. */
  height?: number
  /** Shows a button that enlarges the editor to the whole window. */
  fullscreen?: boolean
}

/**
 * `<formsey-sourcecode>`, field type `sourceCode`: A code editor based on Ace.
 * Ace loads its modes and themes from `/ace`, see the README.
 *
 * With `fullscreen` a button enlarges the editor to the whole window, also from
 * within a dialog. The button or Escape bring it back.
 */
@customField("formsey-sourcecode")
export class SourceCodeField extends LabeledField<SourceCodeFieldDefinition, string> {
  static group = true
  static multiline = true

  @property({ type: String })
  value: string | undefined

  @query("fs-ace")
  editor: Ace | undefined

  /** The editor covers the window. */
  @state()
  protected expanded = false

  /** Height the editor has without full screen. Keeps its place in the form. */
  private place = 0

  /** The value when the editor received the focus. */
  private committed: string | undefined

  constructor() {
    super()
    // Ace has a text area of its own. The form would take its native events for changes without a value.
    const ignoreNative = (e: Event) => { if (!(e instanceof CustomEvent)) e.stopImmediatePropagation() }
    this.addEventListener("input", ignoreNative)
    this.addEventListener("change", ignoreNative)
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    // The browser has closed it, and would hide the editor otherwise
    this.expanded = false
    this.frame?.removeAttribute("popover")
  }

  /** The part that covers the window. It is not moved, because that would create the editor again. */
  private get frame(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>(".cef")
  }

  /** Whether there is a button for full screen. */
  protected get expandable(): boolean {
    return !!this.definition?.fullscreen
  }

  protected renderField(): TemplateResult {
    return html`
    <style>
      fs-ace {
        flex-grow: 1;
        --fs-token-invisible: var(--formsey-palette-1);
        --fs-token-language:  var(--formsey-palette-1);
        --fs-token-keyword: var(--formsey-palette-1);
        --fs-token-string: var(--formsey-palette-1);
        --fs-token-library: var(--formsey-palette-2);
        --fs-token-invalid: var(--formsey-palette-2);
        --fs-token-operator: var(--formsey-palette-2);
        --fs-token-function: var(--formsey-palette-2);
        --fs-token-type: var(--formsey-palette-2);
        --fs-token-comment: var(--formsey-palette-3);
        --fs-token-tag: var(--formsey-palette-3);
        --fs-token-numeric: var(--formsey-palette-3);
        --fs-token-variable: var(--formsey-palette-4);
        --fs-marker-step: var(--formsey-palette-4);
        --fs-marker-stack: var(--formsey-palette-4);
        --fs-marker-selection: var(--formsey-shade, #80808040);
        --fs-marker-selected-word: var(--formsey-shade, #80808040);
        --fs-token-constant: var(--formsey-color, inherit);
        --fs-text-color: var(--formsey-color, inherit);
    }
    </style>
    ${this.expandable ? html`<div class="ce" style=${styleMap(this.expanded ? { "min-height": `${this.place}px` } : {})}><div class="cef" @keydown=${this.escape}>${this.renderEditor()}${this.renderToggle()}</div></div>` : this.renderEditor()}`
  }

  private renderEditor(): TemplateResult {
    const { height, gutter, mode, theme } = this.definition!
    return html`<fs-ace class="input" role="group" style=${styleMap(height ? { "min-height": `${height}px` } : {})} aria-labelledby=${ifDefined(this.labelledBy)} aria-label=${ifDefined(this.accessibleName)} aria-describedby=${ifDefined(this.describedBy)} .value=${String(this.value ?? "")} ?gutter=${gutter} mode=${ifDefined(mode)} theme=${ifDefined(theme)} ?readonly=${this.locked} @change=${this.typed} @focus=${this.entered} @blur=${this.left}></fs-ace>`
  }

  private renderToggle(): TemplateResult {
    const text = translate(this.expanded ? "formsey.exitFullscreen" : "formsey.fullscreen")
    return html`<button type="button" class="ceb" title=${text} aria-label=${text} @click=${this.toggleFullscreen}>${getIcon(this.expanded ? "Exit full screen" : "Full screen")}</button>`
  }

  /** Enlarges the editor to the whole window or brings it back. */
  public async toggleFullscreen() {
    const { frame } = this
    if (!frame) {
      return
    }
    if (this.expanded) {
      frame.hidePopover()
      frame.removeAttribute("popover")
    } else {
      this.place = frame.offsetHeight
      // In front of everything, also of a modal dialog it is in
      frame.setAttribute("popover", "manual")
      frame.showPopover()
    }
    this.expanded = !this.expanded
    await this.updateComplete
    this.resized()
    this.focusControl()
  }

  /** The editor has got another size and place. */
  protected resized() {
    (this.editor as any)?.editor?.resize()
  }

  /** Before Ace, which would take the key. The list and the search of Ace are closed first. */
  private readonly escape = {
    capture: true,
    handleEvent: (e: KeyboardEvent) => {
      const { completer } = (this.editor as any)?.editor || {}
      const inSearch = e.composedPath().some(node => node instanceof Element && node.classList.contains("ace_search"))
      if (e.key == "Escape" && this.expanded && !e.isComposing && !completer?.activated && !inSearch) {
        e.preventDefault()
        e.stopPropagation()
        this.toggleFullscreen()
      }
    }
  }

  protected focusControl(): boolean {
    this.editor?.focus()
    return !!this.editor
  }

  /** The editor reports every key stroke as a change. */
  private typed(e: Event) {
    e.stopPropagation()
    this.edit((<CustomEvent>e).detail.value || undefined)
  }

  private entered(e: Event) {
    this.committed = this.value
    this.focused(e)
  }

  private left(e: Event) {
    if (this.value !== this.committed) {
      this.committed = this.value
      this.commit(this.value)
    }
    this.blurred(e)
  }
}

getLibrary("native").registerField("sourceCode", "formsey-sourcecode", "@formsey/fields-native-extended/SourceCodeField")
