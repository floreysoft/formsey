import { customField, getLibrary, ImageFieldDefinition, LabeledField } from '@formsey/core';
import { html } from "lit";
import { state } from "lit/decorators.js";
import { ifDefined } from 'lit/directives/if-defined.js';

/** Shown if an image cannot be loaded. */
const PLACEHOLDER = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="100" height="100"><path fill="none" stroke="#888" stroke-linejoin="round" d="M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 5M15.5 9.5h.01"/></svg>')

/** `<formsey-image>`, field type `image`: Displays an image, either the one at `url` or the one whose address is the value. */
@customField("formsey-image")
export class ImageField extends LabeledField<ImageFieldDefinition, string> {
  static group = true

  /** The URL that could not be loaded. */
  @state()
  private failedUrl: string | undefined

  renderField() {
    if (this.definition) {
      const { align, width, height, alt, label } = this.definition
      const url = (typeof this.value == "string" && this.value) || this.definition.url
      const failed = !url || this.failedUrl === url
      const text = alt ?? (typeof label == "string" ? label : "")
      return html`<div class="if" style="text-align:${align || "left"}"><img src=${failed ? PLACEHOLDER : url} alt=${text} title=${ifDefined(text || undefined)} style="width:${failed ? "100px" : width || "auto"};${height && !failed ? `height:${height}` : ""}" @error=${() => this.failedUrl = url}></div>`
    }
  }
}

getLibrary("native").registerField("image", "formsey-image", "@formsey/fields-native/ImageField", { focusable: false })
