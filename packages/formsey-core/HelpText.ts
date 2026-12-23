import { guard } from "lit/directives/guard.js";
import type { FieldDefinition } from "./FieldDefinitions";

const ALLOWED = new Set(["a", "b", "strong", "i", "em", "u", "br", "p", "ul", "ol", "li", "code", "pre", "span", "div", "small", "sub", "sup", "h1", "h2", "h3", "h4", "hr"])
/** Removed with everything in them. Of other unknown elements the content is kept. */
const DROPPED = new Set(["script", "style", "iframe", "frame", "object", "embed", "template", "noscript", "link", "meta", "base", "form", "input", "button", "textarea", "select", "title"])
const PROTOCOLS = new Set(["http:", "https:", "mailto:", "tel:"])

/** The address of a link if it leads to a page, a mail address or a phone number, and does not run code. */
function safeLink(address: string | null): string | undefined {
  try {
    return address !== null && PROTOCOLS.has(new URL(address, document.baseURI).protocol) ? address : undefined
  } catch {
    return undefined
  }
}

function copy(source: Node, target: Node) {
  for (const node of source.childNodes) {
    if (node.nodeType == Node.TEXT_NODE) {
      target.appendChild(document.createTextNode(node.textContent || ""))
    } else if (node instanceof Element && node.namespaceURI == "http://www.w3.org/1999/xhtml" && !DROPPED.has(node.localName)) {
      if (!ALLOWED.has(node.localName)) {
        copy(node, target)
        continue
      }
      const element = document.createElement(node.localName)
      const href = element instanceof HTMLAnchorElement ? safeLink(node.getAttribute("href")) : undefined
      if (href !== undefined) {
        element.setAttribute("href", href)
        // Leaving the page would lose what has been entered
        element.setAttribute("target", "_blank")
        element.setAttribute("rel", "noopener noreferrer")
      }
      copy(node, element)
      target.appendChild(element)
    }
  }
}

/**
 * The content of an HTML text with simple formatting and links only. The text
 * is parsed without running or loading anything, and only known elements are
 * created again. Of the attributes only the address of links is taken over.
 */
export function cleanHtml(html: string): DocumentFragment {
  const fragment = document.createDocumentFragment()
  copy(new DOMParser().parseFromString("<!DOCTYPE html><body>" + html, "text/html").body, fragment)
  return fragment
}

/** The help text of a field, to be used in a template. */
export function renderHelpText({ helpText, helpTextFormat }: Pick<FieldDefinition, "helpText" | "helpTextFormat">): unknown {
  return helpTextFormat == "html" && typeof helpText == "string" ? guard([helpText], () => cleanHtml(helpText)) : helpText
}
