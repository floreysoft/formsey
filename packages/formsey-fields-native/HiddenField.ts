import { customField, Field, FieldChangeEvent, FieldDefinition, getLibrary } from '@formsey/core';
import { html, PropertyValues } from "lit";
import { ifDefined } from 'lit/directives/if-defined.js';

/**
 * `<formsey-hiddens>`, field type `hidden`: Not visible. Contributes the
 * `default` of its definition as value, or keeps its value if there is none.
 */
@customField("formsey-hiddens")
export class HiddenField extends Field<FieldDefinition, any> {
  protected willUpdate(changedProperties: PropertyValues) {
    const value = this.definition?.default
    if (value !== undefined && JSON.stringify(this.value) !== JSON.stringify(value)) {
      this.value = value
      this.dispatchEvent(new FieldChangeEvent(this.path(), this.value))
    }
  }

  render() {
    return html`<input type="hidden" name="${ifDefined(this.definition?.name)}" .value=${this.value ?? ""}>`
  }

  protected focusControl() {
    return false
  }
}

getLibrary("native").registerField("hidden", "formsey-hiddens", "@formsey/fields-native/HiddenField", { focusable: false })
