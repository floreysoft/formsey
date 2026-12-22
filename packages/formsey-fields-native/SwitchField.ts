import { customField, getLibrary } from '@formsey/core';
import { html } from "lit";
import { CheckboxField } from './CheckboxField';

/** `<formsey-switch>`, field type `switch`: A checkbox displayed as a switch. */
@customField("formsey-switch")
export class SwitchField extends CheckboxField {
  renderField() {
    if (this.definition) {
      return html`<label class="swl"><div class="sw">${this.renderInput("switch")}<span class="sl"></span></div>${this.definition.controlLabel}</label>`
    }
  }
}

getLibrary("native").registerField("switch", "formsey-switch", "@formsey/fields-native/SwitchField")
