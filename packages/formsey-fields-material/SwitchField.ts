import { customField, getLibrary } from '@formsey/core';
import '@material/web/switch/switch.js';
import type { MdSwitch } from '@material/web/switch/switch.js';
import { html, TemplateResult } from "lit";
import { ifDefined } from 'lit/directives/if-defined.js';
import { live } from 'lit/directives/live.js';
import { CheckboxField } from './CheckboxField';

/**
 * `<formsey-switch-material>`, field type `switch`: A switch rendered with
 * Material Web components.
 */
@customField("formsey-switch-material")
export class SwitchField extends CheckboxField {
  protected renderControl(): TemplateResult {
    return html`<md-switch id=${this.controlId} data-aria-label=${ifDefined(this.controlName)} .name=${this.path()} .disabled=${this.locked} .selected=${live(!!this.value)} @change=${this.changed} @input=${this.inputted} @focusin=${this.focused} @focusout=${this.blurred}></md-switch>`
  }

  protected applyEvent(e: Event) {
    this.value = (<MdSwitch>e.currentTarget).selected
  }
}

getLibrary("material").registerField("switch", "formsey-switch-material", "@formsey/fields-material/SwitchField")
