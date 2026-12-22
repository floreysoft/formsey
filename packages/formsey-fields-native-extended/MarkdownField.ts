import { customField, FieldDefinition, getLibrary, LabeledField } from '@formsey/core';
import DOMPurify from 'dompurify';
import hljs from 'highlight.js/lib/core';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import shell from 'highlight.js/lib/languages/shell';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';
import { html, PropertyValues, TemplateResult } from "lit";
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { Marked } from 'marked';

hljs.registerLanguage('typescript', typescript)
hljs.registerLanguage('javascript', javascript)
hljs.registerLanguage('json', json)
hljs.registerLanguage('shell', shell)
hljs.registerLanguage('html', xml)

const escapeHtml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

// Own instances, so that neither the options nor the hooks affect other users of these libraries
const marked = new Marked({
  gfm: true,
  renderer: {
    code({ text, lang }) {
      const language = lang?.trim().split(/\s/)[0]
      let code: string
      if (!language) {
        code = hljs.highlightAuto(text).value
      } else {
        code = hljs.getLanguage(language) ? hljs.highlight(text, { language }).value : escapeHtml(text)
      }
      return `<pre><code class="hljs">${code}</code></pre>\n`
    }
  }
})

const purifier = DOMPurify(window)
purifier.addHook("afterSanitizeAttributes", node => {
  if (node.nodeName === "A" && node.hasAttribute("href")) {
    node.setAttribute("target", "_blank")
    node.setAttribute("rel", "noopener nofollow")
  }
})

/**
 * Converts markdown to HTML that is safe to display: scripts, event handlers,
 * styles and form controls are removed.
 */
export function renderMarkdown(markdown: string): string {
  return purifier.sanitize(marked.parse(markdown, { async: false }), {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ["style", "form", "input", "button", "textarea", "select", "dialog"],
    FORBID_ATTR: ["style", "id", "name"]
  })
}

/**
 * `<formsey-markdown>`, field type `markdown`: Renders its value or the
 * `default` of its definition as markdown with syntax highlighted code blocks.
 * The user cannot change it.
 */
@customField("formsey-markdown")
export class MarkdownField extends LabeledField<FieldDefinition, string> {
  static group = true

  private source: string | undefined
  private markup = ""

  protected applyDefault() {
    // The default is content, not a value of the form
  }

  protected willUpdate(changedProperties: PropertyValues) {
    super.willUpdate(changedProperties)
    // Without a name the value belongs to the enclosing form
    const value = this.definition?.name ? this.value : undefined
    const source = String(value ?? this.definition?.default ?? "")
    if (source !== this.source) {
      this.source = source
      this.markup = renderMarkdown(source)
    }
  }

  protected renderField(): TemplateResult {
    return html`<div class="content">${unsafeHTML(this.markup)}</div>`
  }

  protected focusControl(): boolean {
    return false
  }
}

getLibrary("native").registerField("markdown", "formsey-markdown", "@formsey/fields-native-extended/MarkdownField", { focusable: false })
