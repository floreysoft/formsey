import { customField, getLibrary, TextFieldDefinition } from '@formsey/core';
import { html } from "lit";
import { ifDefined } from 'lit/directives/if-defined.js';
import { live } from 'lit/directives/live.js';
import { InputField } from './InputField';

/** `<formsey-text>`, field type `text`: Multi line text field. */
@customField("formsey-text")
export class TextField extends InputField<TextFieldDefinition, string> {
  static multiline = true

  protected renderField() {
    if (this.definition) {
      return html`<textarea id=${this.controlId} class="input" rows="3" ?autofocus=${this.definition.autofocus} ?readonly=${this.definition.readonly} ?disabled=${this.definition.disabled} ?required=${this.definition.required} @keydown=${this.keyDown} @input=${this.inputted} @change=${this.changed} @blur=${this.blurred} @focus=${this.focusReceived} name=${this.path()} aria-label=${ifDefined(this.accessibleName)} aria-invalid=${ifDefined(this.ariaInvalidState)} aria-describedby=${ifDefined(this.describedBy)} placeholder=${ifDefined(this.definition.placeholder)} autocomplete=${ifDefined(this.definition.autocomplete)} minlength=${ifDefined(this.definition.minlength)} maxlength=${ifDefined(this.definition.maxlength)} .value=${live(this.displayValue())}></textarea>`
    }
  }

  /** There is no place for fixed texts. */
  protected get affixes(): boolean {
    return false
  }

  /** Keys that edit the text must not trigger actions of an enclosing dialog or toolbar. */
  private keyDown(e: KeyboardEvent) {
    if (["Enter", "ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.stopPropagation()
    }
  }
}

getLibrary("native").registerField("text", "formsey-text", "@formsey/fields-native/TextField")
