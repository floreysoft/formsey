import type { Ace } from '@floreysoft/ace';
import { customField, getLibrary } from '@formsey/core';
//@ts-ignore
import ace from 'ace-builds/src-min-noconflict/ace.js';
//@ts-ignore
import 'ace-builds/src-min-noconflict/ext-language_tools.js';
import { SourceCodeField, SourceCodeFieldDefinition } from './SourceCodeField';
import { placeSuggestions } from './Suggestions';

export interface TemplateTextFieldDefinition extends SourceCodeFieldDefinition {
  placeholder?: string
  /**
   * Names of the variables that are offered while typing, e.g. "customer.name".
   * The default are the `completions` of the context of the form.
   */
  completions?: string[]
  /** Height in pixels of a text with several lines. Without it the field is a single line. */
  height?: number
}

/** Fired when a variable has been chosen. Applications can prevent it and insert something else, also later. */
export class InsertVariableEvent extends CustomEvent<{ name: string, insert: (text: string) => void }> {
  constructor(name: string, insert: (text: string) => void) {
    super("insertVariable", { bubbles: true, composed: true, cancelable: true, detail: { name, insert } })
  }
}

const MAX_SUGGESTIONS = 10

/**
 * The background is the one of the input. The placeholder of Ace is smaller and
 * moved by default. Modes for templates give the start and the end of a variable
 * different types, so Ace would underline the end as a bracket without a start.
 */
const STYLES = ".ace_editor .ace_error_bracket { display: none; } .ace_editor.ace_editor { background-color: transparent; } .ace_editor .ace_placeholder { margin: 0; transform: none; font: inherit; }"

/**
 * The text of Ace is a million pixels wide and high. Browsers need half a second
 * to start dragging an element that contains it. Lines that have been scrolled
 * to are below the smaller area, and Ace would cut them off.
 */
const SIZE_STYLES = " .ace_editor.ace_editor .ace_text-layer { width: 100%; height: 100% !important; overflow: visible; contain: style size layout; }"

/**
 * Ace rounds the height of a line to whole pixels, inputs don't. On scaled
 * screens the text would be a pixel higher than in an input next to it.
 */
const LINE_STYLES = " .ace_editor.formsey-line { line-height: normal; top: calc((var(--formsey-ace-line) - 1lh) / 2); } .formsey-line .ace_line { line-height: normal !important; }"

/** The variables with a part that starts with the prefix. Variables of arrays ("orders[].total") and nested ones come last. */
export function suggestVariables(variables: string[], prefix: string): string[] {
  const count = (text: string, part: string) => text.split(part).length
  return prefix ? [...new Set(variables)].filter(name => name.split(".").some(part => part.startsWith(prefix)))
    .sort((a, b) => count(a, "[]") - count(b, "[]") || count(a, ".") - count(b, ".") || (a < b ? -1 : 1))
    .slice(0, MAX_SUGGESTIONS) : []
}

/**
 * What a chosen variable replaces in its line. The template brings its own
 * `${` and `}`, so those around the cursor are replaced as well. Within an
 * expression such as `${if a}` or `${a;date}` only the name is replaced.
 * @param length number of characters of the word before the cursor
 */
export function findReplacement(line: string, column: number, length: number, name: string): { start: number, end: number, nameOnly: boolean } {
  let start = column - length, end = column
  // The word is only the last part of a name like customer.na
  const path = line.slice(0, column).match(/[\w.[\]]*$/)![0]
  if (path.length > length && name.startsWith(path)) start = column - path.length
  const before = line.slice(0, start)
  const open = before.lastIndexOf("${")
  if (open < 0 || before.indexOf("}", open) >= 0) return { start, end, nameOnly: false }
  end += line.slice(end).match(/^[\w.[\]]*/)![0].length
  const after = line.slice(end)
  const close = after.match(/^\s*\}/)
  // The } may be missing, but not if there is more of the expression
  const nameOnly = !!before.slice(open + 2).trim() || !close && /^[^$]*\}/.test(after)
  return nameOnly ? { start, end, nameOnly } : { start: open, end: end + (close ? close[0].length : 0), nameOnly }
}

/**
 * `<formsey-template-text>`, field type `templateText`: A text that may contain
 * variables such as `${customer.name}`, which are offered while typing. Looks
 * like a text input, or like a text area if it has a `height`. Based on Ace,
 * which loads its modes and themes from `/ace`, see the README.
 *
 * Subclasses can support other templates, see {@link toTemplate} and
 * {@link editorCreated}.
 *
 * @fires insertVariable - a variable has been chosen. To insert something else than `${name}` prevent it and call `detail.insert`
 * @cssprop --formsey-template-background - background, default `--formsey-shade`
 */
@customField("formsey-template-text")
export class TemplateTextField extends SourceCodeField {
  private configured: any

  connectedCallback() {
    super.connectedCallback()
    // Ace is created again if the field has been moved
    if (this.hasUpdated) this.requestUpdate()
  }

  protected focusControl(): boolean {
    // Ace is created after the first update
    this.editor?.updateComplete.then(() => this.editor?.focus())
    return !!this.editor
  }

  /** A single line would not get larger. */
  protected get expandable(): boolean {
    return super.expandable && !!this.definition?.height
  }

  protected resized() {
    super.resized()
    if (this.configured) placeSuggestions(this.configured)
  }

  protected updated(changedProperties: Map<PropertyKey, unknown>) {
    super.updated(changedProperties)
    this.configure()
  }

  /** Called with the Ace editor when it has been created. */
  protected editorCreated(_editor: any): void { }

  /** What is inserted for a variable. */
  protected toTemplate(name: string): string {
    return "${" + name + "}"
  }

  private async configure() {
    const element = this.editor
    if (!element || !this.definition) return
    const { placeholder, height, gutter } = this.definition as TemplateTextFieldDefinition
    element.classList.add("template")
    element.classList.toggle("line", !height)
    await element.updateComplete
    // Ace is created again when the field is moved
    const editor = (element as any).editor
    if (!editor) return
    editor.setOption("placeholder", placeholder || "")
    if (editor === this.configured) return
    this.configured = editor
    ace.require("ace/lib/dom").importCssString(STYLES + SIZE_STYLES + LINE_STYLES, "formsey-template-text", editor.container)
    editor.setOptions({ enableLiveAutocompletion: true, highlightActiveLine: false, fontSize: getComputedStyle(element).fontSize, ...height ? { wrap: true } : { minLines: 1, maxLines: 1 } })
    // The text is at the same position as in other inputs, `.input` has the padding
    if (!gutter) editor.renderer.setPadding(0)
    const showCursor = (show: boolean) => editor.renderer.$cursorLayer.element.style.visibility = show ? "" : "hidden"
    editor.on("focus", () => {
      showCursor(true)
      placeSuggestions(editor)
    })
    editor.on("blur", () => showCursor(false))
    showCursor(editor.isFocused())
    editor.completers = [{
      // Variables can be nested and contain the marker of an array
      identifierRegexps: [/[\w$]/],
      getCompletions: (_editor: any, _session: any, _position: any, prefix: string, callback: (error: null, completions: object[]) => void) =>
        callback(null, suggestVariables(this.completions, prefix).map((name, i) => ({ value: name, caption: name, meta: "variable", score: 1000 - i, completer: this })))
    }]
    if (!height) this.configureLine(element, editor)
    this.editorCreated(editor)
  }

  /** A single line behaves like an input. */
  private configureLine(element: Ace, editor: any) {
    editor.container.style.width = "100%"
    const setLine = () => editor.container.style.setProperty("--formsey-ace-line", editor.renderer.lineHeight + "px")
    editor.renderer.setStyle("formsey-line")
    editor.renderer.on("afterRender", setLine)
    setLine()
    // Around the line is still the input
    element.onmousedown = e => {
      if (e.composedPath()[0] !== element) return
      e.preventDefault()
      editor.focus()
    }
    editor.commands.addCommand({ name: "singleLine", bindKey: { win: "Enter|Shift-Enter", mac: "Enter|Shift-Enter" }, exec: () => { } })
    // A single line does not need a search box
    for (const name of ["find", "replace", "gotoline"]) {
      editor.commands.removeCommand(name)
    }
    // Tab has to reach the next field, the editor would use it to indent
    editor.on("focus", () => ["indent", "outdent"].forEach(name => (element as any).setCommandEnabled(editor, name, false)))
    editor.on("paste", (e: { text: string }) => e.text = e.text.replace(/\s*[\r\n]+\s*/g, " "))
  }

  private get completions(): string[] {
    return (this.definition as TemplateTextFieldDefinition)?.completions || this.context?.completions || []
  }

  /** Called by Ace when a variable has been chosen. */
  insertMatch(editor: any, completion: { value: string }) {
    const { filterText = "" } = editor.completer?.completions || {}
    const position = editor.getCursorPosition()
    const { start, end, nameOnly } = findReplacement(editor.session.getLine(position.row), position.column, filterText.length, completion.value)
    const range = { start: { row: position.row, column: start }, end: { row: position.row, column: end } }
    const insert = (text: string) => {
      editor.session.replace(range, text)
      editor.focus()
    }
    if (nameOnly) {
      // There can't be another template within an expression
      insert(completion.value)
    } else if (this.dispatchEvent(new InsertVariableEvent(completion.value, insert))) {
      insert(this.toTemplate(completion.value))
    }
  }
}

getLibrary("native").registerField("templateText", "formsey-template-text", "@formsey/fields-native-extended/TemplateTextField")
