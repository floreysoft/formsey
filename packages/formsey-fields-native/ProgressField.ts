import { customField, getLanguage, getLibrary, ProgressFieldDefinition, translate } from '@formsey/core';
import { html } from "lit";
import { classMap } from 'lit/directives/class-map.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { LabelField } from './LabelField';

/**
 * `<formsey-progress>`, field type `progress`: Read only: displays the value
 * as a bar. `max` is the value of a full bar. Without a value the bar shows
 * that something is going on, but not how far it is.
 */
@customField("formsey-progress")
export class ProgressField extends LabelField<ProgressFieldDefinition> {
  static group = false

  /** The finished part from 0 to 1, undefined if it is not known. */
  protected get ratio(): number | undefined {
    const { value } = this
    if (value === undefined || value === null || value === "" || isNaN(+value)) {
      return undefined
    }
    const { max = 1 } = this.definition!
    // Nothing to do is done
    return max > 0 ? Math.min(Math.max(+value / max, 0), 1) : 1
  }

  protected renderField() {
    const ratio = this.ratio, { theme } = this.definition!
    const text = ratio === undefined ? undefined : this.format(this.value)
    return html`<div class=${classMap({ p: true, success: theme == "success", warning: theme == "warning", danger: theme == "danger" })}><progress id=${this.controlId} max="1" value=${ifDefined(ratio)} aria-label=${ifDefined(this.accessibleName)}
      aria-describedby=${ifDefined(this.describedBy)} aria-valuetext=${ifDefined(text)}></progress>${text ? html`<span aria-hidden="true">${text}</span>` : undefined}</div>`
  }

  protected format(value: any): string | undefined {
    const { format = "percent", locale, max = 1 } = this.definition!
    const language = locale || getLanguage()
    if (format == "count") {
      const number = new Intl.NumberFormat(language)
      return translate("formsey.progress.count", { value: number.format(+value), max: number.format(max) })
    }
    // Rounded down: 100% means that it is done. The small number makes up for the inaccuracy of e.g. 0.29 * 100
    return format == "percent" ? new Intl.NumberFormat(language, { style: "percent" }).format(Math.floor(this.ratio! * 100 + 1e-9) / 100) : undefined
  }
}

getLibrary("native").registerField("progress", "formsey-progress", "@formsey/fields-native/ProgressField", { focusable: false })
