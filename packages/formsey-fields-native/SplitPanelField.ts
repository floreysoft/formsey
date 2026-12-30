import '@floreysoft/splitter';
import { createField, customField, Field, FormDefinition, getLibrary, SplitPanelDefinition } from '@formsey/core';
import { html, LitElement, PropertyValues } from "lit";

/** Each panel cuts off what is outside of it, so it has its half of the line between them. */
const HANDLE = html`<div class="fsh" aria-hidden="true"></div>`

/**
 * `<formsey-split-panel>`, field types `horizontalSplitPanel` (side by side)
 * and `verticalSplitPanel` (on top of each other): Two nested forms separated
 * by a draggable splitter.
 */
@customField("formsey-split-panel")
export class SplitPanelField extends Field<SplitPanelDefinition, { [key: string]: any }> {
  static container = true

  render() {
    if (!this.definition) return
    const { first, second, direction, type } = this.definition
    return html`<fs-splitter direction=${direction || (type == "verticalSplitPanel" ? "vertical" : "horizontal")}><div class="first">${this.renderPanel(first)}${HANDLE}</div><div class="second">${this.renderPanel(second)}${HANDLE}</div></fs-splitter>`
  }

  protected updated(changedProperties: PropertyValues) {
    super.updated(changedProperties)
    const splitter = this.renderRoot.querySelector<LitElement>(":scope>fs-splitter")
    // The style sheet of the form decides whether something is cut off, see the messages of errors
    splitter?.updateComplete.then(() => Object.assign(splitter.renderRoot.querySelector<HTMLElement>("#split")?.style ?? {}, { overflow: "inherit", minWidth: "0", minHeight: "0" }))
  }

  private renderPanel(panel: FormDefinition) {
    return panel && createField({ library: this.library, context: this.context, settings: this.settings, definition: { ...panel, type: panel.type || "form" }, value: panel.name ? this.value?.[panel.name] : this.value, parentPath: this.path(), errors: this.errors, changeHandler: this.nestedChanged, inputHandler: this.nestedChanged, clickHandler: this.clicked, invalidHandler: this.invalid })
  }
}

const nestedFields = (definition: SplitPanelDefinition) => [definition.first, definition.second].filter(panel => panel).map(panel => ({ ...panel, type: panel.type || "form" }))
for (const type of ["horizontalSplitPanel", "verticalSplitPanel"]) {
  getLibrary("native").registerField(type, "formsey-split-panel", "@formsey/fields-native/SplitPanelField", { nestedFields })
}
