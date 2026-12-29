import { createField, customField, Field, FieldClickEvent, FormDefinition, getLibrary, getUniqueElementId, joinPath, LayoutController, resolveIcon, TabsFieldDefinition, translate, type FieldState } from '@formsey/core';
import { html, TemplateResult } from "lit";
import { property } from "lit/decorators.js";
import { classMap } from 'lit/directives/class-map.js';
import { appear, boxStyles, resize } from './helpers';

/**
 * `<formsey-tabs>`, field type `tabs`: Shows one of several nested forms,
 * selected by tabs. The other forms stay active, so that they are validated as
 * well. Tabs with errors are marked.
 */
@customField("formsey-tabs")
export class TabsField extends Field<TabsFieldDefinition, { [key: string]: any }> {
  static container = true

  @property({ type: Number })
  selectedIndex: number = 0

  protected readonly elementId = getUniqueElementId()
  protected layoutController = new LayoutController(this)

  constructor() {
    super()
    this.addController(this.layoutController)
  }

  render() {
    if (this.definition) {
      const { selections = [], expand, location } = this.definition
      const tabs: TemplateResult[] = []
      const panels: TemplateResult[] = []
      const panelFields = this.nestedFields()
      const errors = [...this.errors?.keys() || []]
      const selectedIndex = Math.min(this.selectedIndex, selections.length - 1)
      selections.forEach((selection, index) => {
        this.layoutController.updateLayout(selection.layout)
        const { inner, background } = boxStyles(this.layoutController)
        const selected = index == selectedIndex
        const invalid = errors.some(path => panelFields[index]?.findField(path)?.valid === false)
        const tabId = `${this.elementId}-tab-${index}`
        const panelId = `${this.elementId}-panel-${index}`
        tabs.push(html`<button type="button" role="tab" id=${tabId} aria-selected=${selected ? "true" : "false"} aria-controls=${panelId} tabindex=${selected ? "0" : "-1"} style=${background} @keydown=${(e: KeyboardEvent) => this.keyDown(e, index)} @click=${(e: Event) => { e.stopPropagation(); this.select(index) }} class=${classMap({ tab: true, selected, expand: !!expand })}>${resolveIcon(selection.icon)}${selection.label}${invalid ? html`<span class="terr" role="img" aria-label=${translate("formsey.tabs.invalid")} title=${translate("formsey.tabs.invalid")}>&#9679;</span>` : undefined}</button>`)
        panels.push(html`<div class="content" role="tabpanel" id=${panelId} aria-labelledby=${tabId} ?hidden=${!selected} style="${inner};${background}">${createField({ library: this.library, context: this.context, settings: this.settings, definition: { type: "form", fields: selection.fields || [], layout: selection.layout, name: selection.name, deferLayout: true } as FormDefinition, value: selection.name ? this.value?.[selection.name] : this.value, parentPath: this.path(), errors: this.errors, changeHandler: this.nestedChanged, inputHandler: this.nestedChanged, clickHandler: this.clicked, invalidHandler: this.invalid })}</div>`)
      })
      const bottom = location == "bottom"
      const tabList = html`<div part="tabs" class="tabs ${bottom ? "bottom" : "top"}" role="tablist">${tabs}</div>`
      return html`<div class="container">${bottom ? undefined : tabList}${panels}${bottom ? tabList : undefined}</div>`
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

  /** Shows the tab that contains the field before the field gets the focus. */
  public focusField(path: string = this.path()): boolean {
    const index = this.nestedFields().findIndex(field => field.findField(path))
    if (index != -1 && index != this.selectedIndex && path !== this.path()) {
      this.selectedIndex = index
      // Hidden controls cannot be focused
      this.performUpdate()
    }
    return super.focusField(path)
  }

  /** Shows a tab and tells the application about it. */
  private async select(index: number) {
    const container = this.renderRoot.querySelector<HTMLElement>(":scope>.container")
    const height = container?.offsetHeight
    const changed = index != this.selectedIndex
    this.selectedIndex = index
    const selection = this.definition?.selections[index]
    this.dispatchEvent(new FieldClickEvent(joinPath(this.path(), selection?.value || selection?.name || selection?.label)));
    await this.updateComplete
    if (container && height !== undefined && changed) {
      resize(container, height)
      appear(container.querySelector(":scope>.content:not([hidden])"))
    }
  }

  private keyDown(e: KeyboardEvent, index: number) {
    const count = this.definition?.selections.length || 1
    let next
    switch (e.key) {
      case "ArrowLeft":
      case "ArrowUp":
        next = (index - 1 + count) % count
        break;
      case "ArrowRight":
      case "ArrowDown":
        next = (index + 1) % count
        break;
      case "Home":
        next = 0
        break;
      case "End":
        next = count - 1
        break;
      default:
        return;
    }
    e.preventDefault()
    e.stopPropagation()
    if (next != index) {
      this.select(next)
      this.performUpdate()
      this.renderRoot.querySelector<HTMLElement>(`#${this.elementId}-tab-${next}`)?.focus()
    }
  }
}

getLibrary("native").registerField("tabs", "formsey-tabs", "@formsey/fields-native/TabsField", {
  nestedFields: (definition: TabsFieldDefinition) => (definition.selections || []).map(selection => ({ ...selection, type: "form", visible: undefined }))
})
