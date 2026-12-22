import { customField, getLibrary } from '@formsey/core';
import { StyledForm as NativeStyledForm } from '@formsey/fields-native/StyledForm';
import { VAADIN_STYLES } from './styles';

/**
 * `<formsey-styled-form-vaadin>`, field type `styledForm`: The root element of
 * a form rendered with the Vaadin library. Fields without a Vaadin component
 * use the native ones, with the colors, fonts and sizes of the Lumo theme.
 *
 * The page has to load the Lumo theme (`@vaadin/vaadin-lumo-styles/lumo.css`).
 * The setting `theme` is "light", "dark" or "auto", the settings `light` and
 * `dark` contain custom properties that change the theme.
 */
@customField("formsey-styled-form-vaadin")
export class StyledForm extends NativeStyledForm {
  static get styles() {
    return [...super.styles, VAADIN_STYLES]
  }

  protected get themeMode(): string {
    return this.settings?.['theme'] ?? "light"
  }

  protected themeProperties(mode: "light" | "dark"): { [key: string]: any } {
    return this.settings?.[mode] || {}
  }
}

getLibrary("vaadin").registerField("styledForm", "formsey-styled-form-vaadin", "@formsey/fields-vaadin/StyledForm", { focusable: false })
