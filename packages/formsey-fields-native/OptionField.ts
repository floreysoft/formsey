import { customField, Field, FieldChangeEvent, getIcon, getLibrary, Option, resolveIcon } from '@formsey/core';
import { html } from "lit";
import { property, query } from "lit/decorators.js";
import { classMap } from 'lit/directives/class-map.js';
import { ifDefined } from 'lit/directives/if-defined.js';

/**
 * `<formsey-option>`, field type `option`: A single entry of a list. The part
 * of the label that matches the search query is highlighted.
 */
@customField("formsey-option")
export class OptionField extends Field<Option, boolean> {
  @property({ type: Boolean })
  hideCheckmark: boolean = false

  /** Part of a list, which decides whether the option gets selected. */
  @property({ type: Boolean })
  passive: boolean = false

  @property({ type: Boolean })
  disabled: boolean = false

  /** False if the option can only be reached with the arrow keys. */
  @property({ type: Boolean })
  tabbable: boolean = true

  /** Highlighted by an enclosing combobox, which keeps the focus. */
  @property({ type: Boolean })
  active: boolean = false

  /** Id of the element with the role `option`. */
  @property()
  optionId: string | undefined

  @property()
  query: string = ""

  @query("button")
  button: HTMLElement | undefined

  render() {
    if (this.definition) {
      const icon = resolveIcon(this.definition.icon)
      return html`<button type="button" id=${ifDefined(this.optionId)} role=${ifDefined(this.passive ? "option" : undefined)} aria-selected=${ifDefined(this.passive ? !!this.value : undefined)} aria-pressed=${ifDefined(this.passive ? undefined : !!this.value)} ?disabled=${this.disabled} @click=${this.clicked} class=${classMap({ left: true, c: !!this.value, active: this.active })} tabindex=${this.tabbable ? "0" : "-1"}>
    ${this.hideCheckmark ? undefined : html`<div class="cm">${this.value ? getIcon("Checkmark") : undefined}</div>`}
    ${icon ? html`<div class="icon">${icon}</div>` : undefined}
    <div class="label">${this.highlight(this.definition.label ?? this.definition.value ?? "")}</div>
    </button>`;
    }
  }

  protected focusControl(): boolean {
    this.button?.focus()
    return !!this.button
  }

  protected clicked(e: Event) {
    e.stopPropagation()
    if (!this.passive) {
      this.value = !this.value
    }
    this.dispatchEvent(new FieldChangeEvent(this.path(), this.value));
  }

  private highlight(label: string) {
    const start = this.query ? label.toLowerCase().indexOf(this.query.toLowerCase()) : -1
    const end = start + this.query?.length
    return start == -1 ? label : html`${label.substring(0, start)}<b>${label.substring(start, end)}</b>${label.substring(end)}`
  }
}

getLibrary("native").registerField("option", "formsey-option", "@formsey/fields-native/OptionField")
