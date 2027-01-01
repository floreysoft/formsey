// The side effect import registers <fs-theme>. The named import below is only
// used as a type and is therefore removed by the compiler.
import '@floreysoft/theme';
import type { Theme } from '@floreysoft/theme';
import { createField, customField, FieldChangeEvent, FieldInputEvent, Form, FormDefinition, getLibrary, InvalidEvent, isFormDefinition } from '@formsey/core';
import { css, html, PropertyValues } from "lit";
import { property, query } from "lit/decorators.js";
import { ifDefined } from 'lit/directives/if-defined.js';
import { FORM_STYLES } from './styles';

/**
 * `<formsey-styled-form>`, field type `styledForm`: The root element of a form
 * rendered with the native library. Provides the shadow root with the
 * stylesheet for all native fields, applies the theme from the settings
 * (colors per light/dark mode, fonts, spacing) and wraps the fields in a
 * native `<form>`.
 */
@customField("formsey-styled-form")
export class StyledForm extends Form {
  static shadowDom = true

  static get styles() {
    return [FORM_STYLES, css`
    :host, .themed, form, fs-theme {
      display: flex;
      flex-grow: 1;
      flex-direction: column;
      max-width: 100%;
      overflow: hidden;
    }

    /* The elements in it cut off everything that is too large, except for the messages of errors */
    :host {
      min-width: 0;
      min-height: 0;
      overflow: visible;
    }

    .themed {
      color: var(--formsey-color, inherit);
      background: var(--styled-form-background, var(--formsey-background, inherit));
    }
  `]
  }

  protected root = false

  /** The active mode of the theme, "light" or "dark". */
  @property()
  mode?: string

  @query("fs-theme")
  theme?: Theme

  private themes?: Map<string, any>

  /** The mode of the theme according to the settings: "light", "dark" or "auto" to follow the operating system. */
  protected get themeMode(): string {
    return this.settings?.['mode'] ?? "light"
  }

  /** The custom properties for a mode. Everything that does not start with `--` is not meant for CSS. */
  protected themeProperties(mode: "light" | "dark"): { [key: string]: any } {
    return { ...this.settings?.['colors']?.[mode], ...this.settings?.['fonts'], ...this.settings?.['spacing'] }
  }

  /**
   * For libraries that set custom properties of this one in their styles for `.themed`. These are closer to the fields than the
   * theme, so the settings would have no effect without being repeated there.
   */
  protected get repeatsSettings(): boolean {
    return false
  }

  protected willUpdate(changedProperties: PropertyValues) {
    super.willUpdate(changedProperties)
    if (!this.hasUpdated) {
      // Known before the theme is rendered, so that the form does not have to be rendered twice
      this.mode = this.themeMode == "auto" ? matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light" : this.themeMode
    }
    if (!this.themes || changedProperties.has("settings")) {
      this.themes = new Map((["light", "dark"] as const).map(mode => [mode, { style: html`<style>* {${toCss(this.themeProperties(mode))}}</style>` }]))
      const webFont = this.settings?.['fonts']?.['loadWebfont']?.['url']
      if (webFont) {
        loadWebFont(webFont)
      }
    }
  }

  render() {
    if (!this.definition) return
    const { action, method, target } = this.definition as FormDefinition
    const field = createField({ id: 'field', library: this.library, context: this.context, settings: this.settings, definition: this.definition, value: this.value, parentPath: this.path(), errors: this.errors, clickHandler: this.clicked, changeHandler: this.changed, inputHandler: this.inputted, invalidHandler: this.invalid });
    const own = this.repeatsSettings ? toCss(Object.fromEntries(Object.entries(this.themeProperties(this.mode == "dark" ? "dark" : "light")).filter(([name]) => name.startsWith("--formsey-")))) : ""
    return html`<fs-theme .mode=${this.themeMode} .themes=${this.themes} @modeSwitched=${this.updateMode}><div class="themed ${this.mode || ""}" style=${ifDefined(own || undefined)}><slot name="top"></slot><form novalidate @submit=${this.submit} @reset=${this.resetForm} action=${ifDefined(action)} method=${ifDefined(method)} target=${ifDefined(target)}>${field}<slot></slot></form></div></fs-theme>`
  }

  protected firstUpdated(): void {
    this.mode = this.theme?.mode
  }

  public path(): string {
    return this.parentPath || ""
  }

  /**
   * A native event that no field has handled stands for no value: it must not replace the one of the form.
   * The same applies to an event without a name if it comes from anything within the fields, e.g. from a
   * component in a `template`, and not from the field of the definition itself.
   */
  private hasValue(e: Event): boolean {
    return e instanceof CustomEvent && (!!e.detail?.name || e.target === e.currentTarget || !isFormDefinition(this.definition))
  }

  protected inputted(e: FieldInputEvent<any>) {
    e.stopPropagation()
    if (this.hasValue(e)) {
      this.dispatchEvent(new FieldInputEvent<any>(e.detail?.name, e.detail?.value));
    }
  }

  protected changed(e: FieldChangeEvent<any>) {
    e.stopPropagation()
    if (this.hasValue(e)) {
      this.dispatchEvent(new FieldChangeEvent(e.detail?.name, e.detail?.value));
    }
  }

  protected invalid(e: InvalidEvent) {
    e.stopPropagation()
    if (e.detail instanceof Map) {
      this.dispatchEvent(new InvalidEvent(e.detail));
    }
  }

  /**
   * Only a valid form is submitted. The application gets a cancelable `submit`
   * event. Without an `action` the browser must not reload the page.
   */
  protected submit(e: SubmitEvent) {
    e.stopPropagation()
    if (!this.reportValidity()) {
      e.preventDefault()
      this.focusFirstError()
      return
    }
    const proceed = this.dispatchEvent(new CustomEvent("submit", { bubbles: true, composed: true, cancelable: true, detail: { value: this.value } }))
    if (!proceed || !(<FormDefinition>this.definition)?.action) {
      e.preventDefault()
    }
  }

  /** The values are not kept in the native controls: let the form restore them. */
  protected resetForm(e: Event) {
    e.preventDefault()
    e.stopPropagation()
    this.dispatchEvent(new CustomEvent("reset", { bubbles: true, composed: true }))
  }

  protected updateMode(e: CustomEvent) {
    this.mode = e.detail
  }
}

function toCss(properties: { [key: string]: any }): string {
  return Object.entries(properties)
    .filter(([key, value]) => key.startsWith("--") && value !== undefined && value !== "")
    .map(([key, value]) => `${key}:${value};`).join("")
}

/** Adds the stylesheet of a web font to the page. Fonts cannot be loaded within a shadow root. */
function loadWebFont(url: string) {
  if (![...document.head.querySelectorAll<HTMLLinkElement>("link[data-formsey-font]")].some(link => link.dataset.formseyFont === url)) {
    const link = document.createElement("link")
    link.rel = "stylesheet"
    link.href = url
    link.dataset.formseyFont = url
    document.head.appendChild(link)
  }
}

getLibrary("native").registerField("styledForm", "formsey-styled-form", "@formsey/fields-native/StyledForm", { focusable: false })
