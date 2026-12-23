import { customField, getLibrary, IframeFieldDefinition, LabeledField, translate } from '@formsey/core';
import { html } from "lit";
import { state } from "lit/decorators.js";
import { alignStyle, cssSize } from './helpers';

const DEFAULT_HEIGHT = "300px"

/** `<formsey-iframe>`, field type `iframe`: Embeds another page. Has no value. */
@customField("formsey-iframe")
export class IframeField extends LabeledField<IframeFieldDefinition, string> {
  static group = true

  /** Height of the content in pixels, if the page may be read. */
  @state()
  private contentHeight: number | undefined

  /** The new height is applied with the next frame, otherwise the browser reports a loop. */
  private observer = new ResizeObserver(() => requestAnimationFrame(() => this.measure()))

  disconnectedCallback() {
    this.observer.disconnect()
    super.disconnectedCallback()
  }

  renderField() {
    const url = this.pageUrl(this.definition?.url)
    if (this.definition && url) {
      const { width = "100%", height = DEFAULT_HEIGHT, align, label } = this.definition
      return html`<iframe title=${typeof label == "string" ? label : this.definition.ariaLabel || translate("formsey.iframe")} src=${url} style="width:${cssSize(width)};height:${height != "auto" ? cssSize(height) : this.contentHeight === undefined ? DEFAULT_HEIGHT : this.contentHeight + "px"};${alignStyle(align)}" loading="lazy" allowfullscreen @load=${this.loaded}></iframe>`
    }
  }

  /** The document of the page, undefined if it belongs to another server. */
  private get page(): HTMLElement | undefined {
    try {
      return this.renderRoot.querySelector("iframe")?.contentDocument?.documentElement
    } catch {
      return undefined
    }
  }

  private loaded() {
    this.observer.disconnect()
    const page = this.definition?.height == "auto" ? this.page : undefined
    if (page) {
      // The content can grow without the page, if the page is as high as its window
      [page, page.querySelector("body")].forEach(element => element && this.observer.observe(element))
    }
    this.measure()
  }

  private measure() {
    const page = this.definition?.height == "auto" ? this.page : undefined
    const height = page && Math.ceil(Math.max(page.getBoundingClientRect().height, page.querySelector("body")?.scrollHeight || 0))
    this.contentHeight = height || undefined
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
