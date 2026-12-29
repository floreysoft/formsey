import { customField, getLibrary, Option, resolveIcon } from '@formsey/core';
import { MultipleChoiceField as NativeMultipleChoiceField } from '@formsey/fields-native/MultipleChoiceField';
import '@material/web/radio/radio.js';
import type { MdRadio } from '@material/web/radio/radio.js';
import { html, TemplateResult } from "lit";
import { live } from 'lit/directives/live.js';

/**
 * `<formsey-multiple-choice-material>`, field type `multipleChoice`: A group
 * of radio buttons rendered with Material Web components.
 */
@customField("formsey-multiple-choice-material")
export class MultipleChoiceField extends NativeMultipleChoiceField {
  protected renderRadio(label: string, checked: boolean, value: string, select: (e: Event) => void, option?: Option): TemplateResult {
    const icon = resolveIcon(option?.icon)
    const { description } = option || {}
    return html`<label class="control"><md-radio touch-target="wrapper" aria-label=${description ? `${label}, ${description}` : label} .name=${this.path() || this.elementId} .value=${value} .checked=${live(checked)} .disabled=${this.locked} @change=${select} @input=${this.ignored} @focusin=${this.focused} @focusout=${this.blurred}></md-radio>${icon ? html`<span class="oi">${icon}</span>` : undefined}${description ? html`<span><span>${label}</span><span class="od">${description}</span></span>` : label}</label>`
  }

  protected get radios(): MdRadio[] {
    return [...this.renderRoot.querySelectorAll<MdRadio>("md-radio")]
  }
}

getLibrary("material").registerField("multipleChoice", "formsey-multiple-choice-material", "@formsey/fields-material/MultipleChoiceField")
