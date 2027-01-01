import { customField, getLibrary, type Settings } from '@formsey/core';
import { StyledForm as NativeStyledForm } from '@formsey/fields-native/StyledForm';
import { MATERIAL_STYLES } from './styles';

const THEMES = {
  light: {
    "--md-sys-color-primary": "#6750a4",
    "--md-sys-color-on-primary": "#ffffff",
    "--md-sys-color-primary-container": "#eaddff",
    "--md-sys-color-on-primary-container": "#21005d",
    "--md-sys-color-secondary-container": "#e8def8",
    "--md-sys-color-on-secondary-container": "#1d192b",
    "--md-sys-color-error": "#b3261e",
    "--md-sys-color-on-error": "#ffffff",
    "--md-sys-color-surface": "#fef7ff",
    "--md-sys-color-on-surface": "#1d1b20",
    "--md-sys-color-on-surface-variant": "#49454f",
    "--md-sys-color-surface-container": "#f3edf7",
    "--md-sys-color-surface-container-high": "#ece6f0",
    "--md-sys-color-surface-container-highest": "#e6e0e9",
    "--md-sys-color-outline": "#79747e",
    "--md-sys-color-outline-variant": "#cac4d0"
  },
  dark: {
    "--md-sys-color-primary": "#d0bcff",
    "--md-sys-color-on-primary": "#381e72",
    "--md-sys-color-primary-container": "#4f378b",
    "--md-sys-color-on-primary-container": "#eaddff",
    "--md-sys-color-secondary-container": "#4a4458",
    "--md-sys-color-on-secondary-container": "#e8def8",
    "--md-sys-color-error": "#f2b8b5",
    "--md-sys-color-on-error": "#601410",
    "--md-sys-color-surface": "#141218",
    "--md-sys-color-on-surface": "#e6e0e9",
    "--md-sys-color-on-surface-variant": "#cac4d0",
    "--md-sys-color-surface-container": "#211f26",
    "--md-sys-color-surface-container-high": "#2b2930",
    "--md-sys-color-surface-container-highest": "#36343b",
    "--md-sys-color-outline": "#938f99",
    "--md-sys-color-outline-variant": "#49454f"
  }
}

/**
 * `<formsey-styled-form-material>`, field type `styledForm`: The root element
 * of a form rendered with the Material library. Fields without a Material
 * component use the native ones, with the colors, fonts and sizes of the theme.
 *
 * The setting `theme` is an object. `theme.selected` is "light", "dark",
 * "custom" for the changes in `theme.custom`, or "none" if the page defines the
 * custom properties `--md-sys-color-*` itself. Without it, and for "custom", the
 * setting `mode` of the native library decides: "light" (default), "dark" or
 * "auto". So a form can change its library and keep its settings.
 */
@customField("formsey-styled-form-material")
export class StyledForm extends NativeStyledForm {
  static get styles() {
    return [...super.styles, MATERIAL_STYLES]
  }

  private get selectedTheme(): string | undefined {
    const { theme } = (this.settings || {}) as Settings
    return typeof theme == "string" ? theme : theme?.selected
  }

  protected get themeMode(): string {
    const { selectedTheme } = this
    return selectedTheme == "light" || selectedTheme == "dark" || selectedTheme == "auto" ? selectedTheme : super.themeMode
  }

  protected get repeatsSettings() {
    return true
  }

  protected themeProperties(mode: "light" | "dark"): { [key: string]: any } {
    switch (this.selectedTheme) {
      case "none": return {}
      case "custom": return { ...THEMES[mode], ...this.settings?.['theme']?.['custom'] }
      default: return THEMES[mode]
    }
  }
}

getLibrary("material").registerField("styledForm", "formsey-styled-form-material", "@formsey/fields-material/StyledForm", { focusable: false })
