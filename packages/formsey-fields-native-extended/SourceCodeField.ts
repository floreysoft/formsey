// The side effect import registers <fs-ace>. The named import below is only
// used as a type and is therefore removed by the compiler.
import '@floreysoft/ace';
import type { Ace } from '@floreysoft/ace';
import { customField, getLibrary, InputFieldDefinition, LabeledField } from '@formsey/core';
import { html, TemplateResult } from "lit";
import { property, query } from "lit/decorators.js";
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
}

/**
 * `<formsey-sourcecode>`, field type `sourceCode`: A code editor based on Ace.
 * Ace loads its modes and themes from `/ace`, see the README.
 */
@customField("formsey-sourcecode")
export class SourceCodeField extends LabeledField<SourceCodeFieldDefinition, string> {
  static group = true

  @property({ type: String })
  value: string | undefined

  @query("fs-ace")
  editor: Ace | undefined

  /** The value when the editor received the focus. */
  private committed: string | undefined

  constructor() {
    super()
    // Ace has a text area of its own. The form would take its native events for changes without a value.
    const ignoreNative = (e: Event) => { if (!(e instanceof CustomEvent)) e.stopImmediatePropagation() }
    this.addEventListener("input", ignoreNative)
    this.addEventListener("change", ignoreNative)
  }

  protected renderField(): TemplateResult {
    const { height, gutter, mode, theme } = this.definition!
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
    <fs-ace class="input" role="group" style=${styleMap(height ? { "min-height": `${height}px` } : {})} aria-labelledby=${ifDefined(this.labelledBy)} aria-label=${ifDefined(this.accessibleName)} aria-describedby=${ifDefined(this.describedBy)} .value=${this.value ?? ""} ?gutter=${gutter} mode=${ifDefined(mode)} theme=${ifDefined(theme)} ?readonly=${this.locked} @change=${this.typed} @focus=${this.entered} @blur=${this.left}></fs-ace>`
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
