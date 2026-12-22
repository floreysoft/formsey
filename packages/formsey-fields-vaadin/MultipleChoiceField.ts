import { customField, getLibrary } from '@formsey/core';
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
  protected renderRadio(label: string, checked: boolean, value: string, select: (e: Event) => void): TemplateResult {
    return html`<vaadin-radio-button .label=${label} .name=${this.path() || this.elementId} .value=${value} .checked=${live(checked)} .disabled=${this.locked} @change=${select} @input=${this.ignored} @focusin=${this.focused} @focusout=${this.blurred}></vaadin-radio-button>`
  }
}

getLibrary("vaadin").registerField("multipleChoice", "formsey-multiple-choice-vaadin", "@formsey/fields-vaadin/MultipleChoiceField")
