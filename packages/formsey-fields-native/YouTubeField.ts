import { customField, getLibrary, LabeledField, translate, YouTubeFieldDefinition } from '@formsey/core';
import { html } from "lit";
import { alignStyle, cssSize } from './helpers';

/**
 * `<formsey-youtube>`, field type `youtube`: Embeds a YouTube video in the
 * privacy-enhanced mode. Has no value.
 */
@customField("formsey-youtube")
export class YouTubeField extends LabeledField<YouTubeFieldDefinition, string> {
  static group = true

  renderField() {
    const id = this.extractVideoId(this.definition?.url || "")
    if (this.definition && id) {
      const { width = "100%", align, label } = this.definition
      return html`<div class="fs-video" style="width:${cssSize(width)};aspect-ratio:16/9;${alignStyle(align)}"><iframe title=${typeof label == "string" ? label : this.definition.ariaLabel || translate("formsey.video")} src="https://www.youtube-nocookie.com/embed/${id}" loading="lazy" allowfullscreen></iframe></div>`
    }
  }

  /** Accepts the id of the video and all usual forms of links. */
  protected extractVideoId(url: string): string | undefined {
    return url.match(/(?:[?&]v=|youtu\.be\/|\/embed\/|\/shorts\/|\/live\/)([\w-]+)/)?.[1] || url.match(/^[\w-]+$/)?.[0]
  }
}

getLibrary("native").registerField("youtube", "formsey-youtube", "@formsey/fields-native/YouTubeField", { focusable: false })
