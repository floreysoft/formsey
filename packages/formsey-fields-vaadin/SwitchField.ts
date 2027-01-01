import { customField, getLibrary } from '@formsey/core';
import '@vaadin/switch';
import { CheckboxField } from './CheckboxField';

/** `<formsey-switch-vaadin>`, field type `switch`: A switch rendered with Vaadin web components. */
@customField("formsey-switch-vaadin")
export class SwitchField extends CheckboxField {
  protected get tag() {
    return "vaadin-switch"
  }
}

getLibrary("vaadin").registerField("switch", "formsey-switch-vaadin", "@formsey/fields-vaadin/SwitchField")
