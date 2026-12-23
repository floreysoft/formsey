//@ts-ignore
import ace from 'ace-builds/src-min-noconflict/ace.js';
//@ts-ignore
import 'ace-builds/src-min-noconflict/ext-language_tools.js';

/** The style sheet of the list, which Ace only adds to the page. */
const STYLES = "autocompletion.css"

/** The modal dialog or popover that contains an element, also across shadow roots. */
export function findTopLayer(element: Element): Element | undefined {
  for (let node: Node | null = element; node; node = node instanceof ShadowRoot ? node.host : node.parentNode) {
    if (node instanceof Element && node.matches("dialog:modal, :popover-open")) {
      return node
    }
  }
  return undefined
}

/**
 * Ace adds the list of suggestions to the body of the page. There it is behind
 * a modal dialog and cannot be clicked, so it has to be within the dialog.
 */
export function placeSuggestions(editor: any) {
  const { Autocomplete } = ace.require("ace/autocomplete")
  const layer = findTopLayer(editor.container)
  if (editor.completer && (editor.completer.parentNode || undefined) !== layer) {
    // The list is only created once. Without an editor there is none yet.
    editor.completer.editor ? editor.completer.destroy() : editor.completer = null
  }
  const completer = Autocomplete.for(editor)
  if (!layer || completer.parentNode === layer) return
  completer.parentNode = layer
  const create = completer.$init
  completer.$init = function () {
    const popup = create.call(this)
    const { container, renderer } = this.popup
    if (container.getRootNode() instanceof ShadowRoot) {
      renderer.attachToShadowRoot()
      ace.require("ace/lib/dom").importCssString(document.getElementById(STYLES)?.textContent || "", STYLES, container)
    }
    return popup
  }
}
