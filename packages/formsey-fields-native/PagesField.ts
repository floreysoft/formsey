import { ButtonFieldDefinition, createField, customField, Field, FieldClickEvent, FormDefinition, getLibrary, getUniqueElementId, hasRules, isVisible, joinPath, LayoutController, Page, PagesFieldDefinition, resolveIcon, translate, withScope, type FieldState } from '@formsey/core';
import { html, PropertyValues, TemplateResult } from "lit";
import { property } from "lit/decorators.js";
import { classMap } from 'lit/directives/class-map.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { repeat } from 'lit/directives/repeat.js';
import './ButtonField';
import { appear, boxStyles, cssSize, resize } from './helpers';
import { Waiting } from './Waiting';

/**
 * `<formsey-pages>`, field type `pages`: Shows nested forms one after the other
 * like a wizard. The user can only go on once the page is valid, Enter stands
 * for the button to go on.
 *
 * Fires click events with the path of the field and `back`, `next`, `done` or `cancel`. If
 * a listener of `next` needs time, see `FieldClickEvent.waitUntil`, the next page
 * is shown when it is done. If it fails the page stays and shows the error.
 * Pages can depend on the answers with a rule in `visible`. Hidden pages are
 * skipped. The definition may also get other pages at any time. In both cases
 * the current page stays visible.
 */
@customField("formsey-pages")
export class PagesField extends Field<PagesFieldDefinition, { [key: string]: any }> {
  static container = true

  /** The current one of the pages that are not hidden. */
  @property({ type: Number })
  selectedIndex: number = 0

  protected readonly elementId = getUniqueElementId()
  protected layoutController = new LayoutController(this)
  private readonly waiting = new Waiting(this)
  /** The pages that are not hidden, as of the last update. */
  private shown: Page[] = []

  constructor() {
    super()
    this.addController(this.layoutController)
  }

  /** The forms of the pages, without the buttons. */
  private get pages(): Field<any, any>[] {
    return this.nestedFields().filter(field => field.parentElement?.parentElement?.classList.contains("page"))
  }

  protected willUpdate(changedProperties: PropertyValues) {
    const previous = this.shown[this.selectedIndex]
    const scopes = this.innerContext().scopes
    const pages = this.shown = (this.definition?.pages || []).filter(page => isVisible(page.visible, scopes))
    if (previous && !changedProperties.has("selectedIndex")) {
      // Pages before the current one may have been added or removed
      const index = pages.findIndex(page => pageKey(page) === pageKey(previous))
      this.selectedIndex = index == -1 ? this.selectedIndex : index
    }
    this.selectedIndex = Math.max(0, Math.min(this.selectedIndex, pages.length - 1))
  }

  render() {
    if (this.definition) {
      const { progress, header, height, cancel, cancelPosition, back, next, done } = this.definition
      const pages = this.shown
      const context = this.innerContext()
      const last = this.selectedIndex >= pages.length - 1
      const contents = repeat(pages, page => this.definition!.pages.indexOf(page), (page, index) => {
        this.layoutController.updateLayout(page.layout)
        const { inner, background } = boxStyles(this.layoutController)
        const { label, helpText, helpTextFormat, fields = [], layout, name } = page
        return html`<div class="page" id="${this.elementId}-page-${index}" role="group" aria-label=${this.position(index)} tabindex="-1" ?hidden=${index != this.selectedIndex} ?inert=${this.waiting.active} style=${background}><div class="fields" style=${inner}>${createField({ library: this.library, context, settings: this.settings, definition: { type: "form", label: header ? undefined : label, helpText, helpTextFormat, fields, layout, name, deferLayout: true } as FormDefinition, value: name ? this.value?.[name] : this.value, parentPath: this.path(), errors: this.errors, changeHandler: this.nestedChanged, inputHandler: this.nestedChanged, clickHandler: this.clicked, invalidHandler: this.invalid })}</div></div>`
      })
      const steps = this.steps()
      const dots = progress == "labels" ? undefined : steps
      const cancelButton = cancel ? this.button("cancel", { text: translate("formsey.cancel"), ...cancel }, this.cancelClicked) : undefined
      const cancelLast = cancelPosition == "end"
      const { icon, label } = pages[this.selectedIndex] || {}
      return html`<div class=${classMap({ container: true, framed: !!header, fixed: !!height })} style=${ifDefined(height ? `height:${cssSize(height)}` : undefined)} aria-busy=${ifDefined(this.waiting.active || undefined)} @keydown=${this.keyDown}>${header ? html`<header part="header">${resolveIcon(icon)}<span>${label}</span></header>` : undefined}${progress == "labels" ? steps : undefined}${contents}
        ${this.waiting.renderFailure()}
        <div part="actions" class=${classMap({ actions: true, cancelLast })}>
          <div class="start">${cancelLast ? dots : cancelButton}</div>
          ${cancelLast ? undefined : dots}
          <div class="end">
            ${this.selectedIndex > 0 ? html`<div class="back">${this.button("back", { text: translate("formsey.pages.back"), icon: "Back", ...back }, this.backClicked)}</div>` : undefined}
            <div class="forward">${!last ? this.button("next", { text: translate("formsey.pages.next"), icon: "Forward", iconPosition: "end", theme: "primary", ...next }, this.nextClicked) : done !== false ? this.button("done", { text: translate("formsey.pages.done"), theme: "primary", ...done }, this.doneClicked) : undefined}</div>
            ${cancelLast ? cancelButton : undefined}
          </div>
        </div>
      </div>`
    }
  }

  /** The visible one stays visible if the form gets another library. */
  public saveState(): FieldState {
    return { ...super.saveState(), selectedIndex: this.selectedIndex }
  }

  public restoreState(state: FieldState) {
    this.selectedIndex = state.selectedIndex ?? this.selectedIndex
    super.restoreState(state)
  }

  /** Rules can also refer to the values of the pages. */
  private innerContext(): any {
    return withScope(this.context, this.definition ? pageForms(this.definition) : [], this.value)
  }

  /** Shows a page without validating the current one, e.g. after the server has answered. */
  public async show(index: number) {
    const container = this.renderRoot.querySelector<HTMLElement>(":scope>.container")
    const height = container?.offsetHeight
    const before = this.selectedIndex
    this.selectedIndex = index
    await this.updateComplete
    if (container && height !== undefined && before != this.selectedIndex) {
      const page = container.querySelector<HTMLElement>(":scope>.page:not([hidden])")
      resize(container, height)
      appear(page)
      const form = this.pages[this.selectedIndex]
      if (!form?.focusField(form.path())) {
        page?.focus()
      }
    }
  }

  /** Shows the page that contains the field before the field gets the focus. */
  public focusField(path: string = this.path()): boolean {
    const pages = this.pages
    if (path === this.path()) {
      const current = pages[this.selectedIndex]
      return !!current?.focusField(current.path())
    }
    const index = pages.findIndex(page => page.findField(path))
    if (index != -1 && index != this.selectedIndex) {
      this.selectedIndex = index
      // Hidden controls cannot be focused
      this.performUpdate()
    }
    return super.focusField(path)
  }

  /** The text for screen readers, e.g. "Page 2 of 4: Address". */
  private position(index: number): string {
    const pages = this.shown
    const text = translate("formsey.pages.position", { number: index + 1, total: pages.length })
    const label = pages[index]?.label
    return typeof label == "string" && label ? `${text}: ${label}` : text
  }

  /** Shows which page is the current one. Pages with errors are marked. */
  private steps(): TemplateResult | undefined {
    const { progress } = this.definition!
    const pages = this.shown
    if (progress == "none" || pages.length < 2) {
      return undefined
    }
    const forms = this.pages
    const errors = [...this.errors?.keys() || []]
    const items = pages.map((page, index) => {
      const current = index == this.selectedIndex
      const invalid = errors.some(path => forms[index]?.findField(path)?.valid === false)
      const error = invalid ? translate("formsey.tabs.invalid") : ""
      const content = progress == "labels" ?
        html`<span class="number" aria-hidden="true">${index + 1}</span>${resolveIcon(page.icon)}<span>${page.label}</span><span class="hint">${error}</span>` :
        html`<span class="hint">${this.position(index)} ${error}</span>`
      return html`<li class=${classMap({ passed: this.selectedIndex > index, current, invalid })} aria-current=${ifDefined(current ? "step" : undefined)}>${content}</li>`
    })
    return html`<ol part="steps" class="steps ${progress == "labels" ? "labels" : "dots"}">${items}</ol>`
  }

  private button(name: string, definition: Partial<ButtonFieldDefinition>, clickHandler: (e: FieldClickEvent) => void): TemplateResult | undefined {
    return createField({ library: this.library, context: this.context, settings: this.settings, definition: { ...definition, type: "button", name } as ButtonFieldDefinition, parentPath: this.path(), clickHandler })
  }

  private backClicked(e: FieldClickEvent) {
    e.stopPropagation()
    this.waiting.abort()
    this.show(this.selectedIndex - 1)
    this.dispatchEvent(new FieldClickEvent(joinPath(this.path(), "back"), this.value))
  }

  /** What cancelling means is up to the application, nothing is checked. */
  private cancelClicked(e: FieldClickEvent) {
    e.stopPropagation()
    this.waiting.abort()
    this.dispatchEvent(new FieldClickEvent(joinPath(this.path(), "cancel"), this.value, undefined, undefined, e))
  }

  private nextClicked(e: FieldClickEvent) {
    e.stopPropagation()
    const page = this.pages[this.selectedIndex]
    this.waiting.clear()
    if (!page || page.reportValidity()) {
      this.waiting.dispatch(new FieldClickEvent(joinPath(this.path(), "next"), this.value), e, () => this.show(this.selectedIndex + 1), () => this.focusFirstError(this.pages))
    } else {
      this.focusFirstError([page])
    }
  }

  private doneClicked(e: FieldClickEvent) {
    e.stopPropagation()
    const done = this.definition?.done
    this.waiting.clear()
    if ((done && done.buttonType == "submit") || this.reportValidity()) {
      // Submitting validates the whole form
      this.waiting.dispatch(new FieldClickEvent(joinPath(this.path(), "done"), this.value), e, () => { }, () => this.focusFirstError(this.pages))
    } else {
      this.focusFirstError(this.pages)
    }
  }

  private focusFirstError(pages: Field<any, any>[]) {
    const first = [...this.errors?.keys() || []].find(path => pages.some(page => page.findField(path)?.valid === false))
    if (first !== undefined) {
      this.focusField(first)
    }
  }

  private async keyDown(e: KeyboardEvent) {
    const target = e.composedPath()[0]
    if (e.key == "Enter" && !e.defaultPrevented && !e.isComposing && target instanceof HTMLInputElement && target.type != "file") {
      const button = () => this.renderRoot.querySelector<HTMLElement>(":scope>.container>.actions>.end>.forward button")
      if (button()) {
        // Must not submit the enclosing form before the last page
        e.preventDefault()
        e.stopPropagation()
        // Text that has just been entered is committed first
        target.blur()
        target.focus()
        if (hasRules(this.definition)) {
          // The text can add or remove the pages after this one
          await new Promise(resolve => setTimeout(resolve))
        }
        button()?.click()
      }
    }
  }
}

/** The pages as fields of the type `form`. */
function pageForms(definition: PagesFieldDefinition): FormDefinition[] {
  return (definition.pages || []).map(page => ({ ...page, type: "form" }))
}

/** Identifies a page after the definition has changed. */
function pageKey(page: Page) {
  return page.name ?? page.value ?? page.label
}

getLibrary("native").registerField("pages", "formsey-pages", "@formsey/fields-native/PagesField", {
  nestedFields: pageForms
})
