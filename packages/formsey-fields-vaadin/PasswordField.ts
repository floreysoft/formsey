import { customField, getLibrary, StringFieldDefinition } from '@formsey/core';
import '@vaadin/password-field';
import { InputField } from './InputField';

/**
 * `<formsey-password-vaadin>`, field type `password`: A password field
 * rendered with Vaadin web components. The setting `hideRevealPasswordButton`
 * removes the button that shows the password.
 */
@customField("formsey-password-vaadin")
export class PasswordField extends InputField<StringFieldDefinition, string> {
  protected get tag() {
    return "vaadin-password-field"
  }

  protected updateInput() {
    super.updateInput()
    this.component.revealButtonHidden = !!this.settings?.['hideRevealPasswordButton']
  }
}

getLibrary("vaadin").registerField("password", "formsey-password-vaadin", "@formsey/fields-vaadin/PasswordField")
