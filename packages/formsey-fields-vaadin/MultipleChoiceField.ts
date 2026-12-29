import { customField, getLibrary, Option, resolveIcon } from '@formsey/core';
import { MultipleChoiceField as NativeMultipleChoiceField } from '@formsey/fields-native/MultipleChoiceField';
import '@vaadin/radio-group/vaadin-radio-button.js';
import { html, TemplateResult } from "lit";
import { live } from 'lit/directives/live.js';

/**
 * `<formsey-multiple-choice-vaadin>`, field type `multipleChoice`: A group of
 * radio buttons rendered with Vaadin web components.
 */
@customField("formsey-multiple-choice-vaadin")
export class MultipleChoiceField extends NativeMultipleChoiceField {
  protected renderRadio(label: string, checked: boolean, value: string, select: (e: Event) => void, option?: Option): TemplateResult {
    const icon = resolveIcon(option?.icon)
    const { description } = option || {}
    const rich = icon || description
    return html`<vaadin-radio-button .label=${rich ? undefined : label} .name=${this.path() || this.elementId} .value=${value} .checked=${live(checked)} .disabled=${this.locked} @change=${select} @input=${this.ignored} @focusin=${this.focused} @focusout=${this.blurred}>${rich ? html`<label slot="label">${icon ? html`<span class="oi">${icon}</span>` : undefined}<span class="rl">${description ? html`<span>${label}</span> <span class="od">${description}</span>` : label}</span></label>` : undefined}</vaadin-radio-button>`
  }
}

getLibrary("vaadin").registerField("multipleChoice", "formsey-multiple-choice-vaadin", "@formsey/fields-vaadin/MultipleChoiceField")
