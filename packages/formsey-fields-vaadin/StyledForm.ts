import { customField, getLibrary } from '@formsey/core';
import { StyledForm as NativeStyledForm } from '@formsey/fields-native/StyledForm';
import { VAADIN_STYLES } from './styles';

/**
 * `<formsey-styled-form-vaadin>`, field type `styledForm`: The root element of
 * a form rendered with the Vaadin library. Fields without a Vaadin component
 * use the native ones, with the colors, fonts and sizes of the Lumo theme.
 *
 * The page has to load the Lumo theme (`@vaadin/vaadin-lumo-styles/lumo.css`).
 * The setting `theme` is "light", "dark" or "auto". Without it the setting
 * `mode` of the native library decides, so that a form can change its library
 * and keep its settings. The settings `light` and
 * `dark` contain custom properties that change the theme.
 */
@customField("formsey-styled-form-vaadin")
export class StyledForm extends NativeStyledForm {
  static get styles() {
    return [...super.styles, VAADIN_STYLES]
  }

  protected get themeMode(): string {
    const theme = this.settings?.['theme']
    return typeof theme == "string" ? theme : super.themeMode
  }

  protected get repeatsSettings() {
    return true
  }

  protected themeProperties(mode: "light" | "dark"): { [key: string]: any } {
    return this.settings?.[mode] || {}
  }
}

getLibrary("vaadin").registerField("styledForm", "formsey-styled-form-vaadin", "@formsey/fields-vaadin/StyledForm", { focusable: false })
