import { customField, getLibrary, IframeFieldDefinition, LabeledField, translate } from '@formsey/core';
import { html } from "lit";
import { alignStyle, cssSize } from './helpers';

/** `<formsey-iframe>`, field type `iframe`: Embeds another page. Has no value. */
@customField("formsey-iframe")
export class IframeField extends LabeledField<IframeFieldDefinition, string> {
  static group = true

  renderField() {
    const url = this.pageUrl(this.definition?.url)
    if (this.definition && url) {
      const { width = "100%", height = "300px", align, label } = this.definition
      return html`<iframe title=${typeof label == "string" ? label : this.definition.ariaLabel || translate("formsey.iframe")} src=${url} style="width:${cssSize(width)};height:${cssSize(height)};${alignStyle(align)}" loading="lazy" allowfullscreen></iframe>`
    }
  }

  /** Only web pages: other addresses, e.g. `javascript:`, could run code in the page of the form. */
  protected pageUrl(url: string | undefined): string | undefined {
    if (url) {
      try {
        const { protocol, href } = new URL(url, document.baseURI)
        return protocol == "https:" || protocol == "http:" ? href : undefined
      } catch {
        return undefined
      }
    }
  }
}

getLibrary("native").registerField("iframe", "formsey-iframe", "@formsey/fields-native/IframeField", { focusable: false })
