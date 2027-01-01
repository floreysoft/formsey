import { createField, customField, Field, FormDefinition, getLibrary, LayoutController, PanelFieldDefinition, resolveIcon } from '@formsey/core';
import type { BoxLayout } from '@formsey/core/Layouts.js';
import { html } from "lit";
import { boxStyles } from './helpers';

/**
 * `<formsey-panel>`, field type `panel`: A nested form with a header showing
 * an icon and the label. Its corners are round unless the `border` of its layout
 * is `sharp`. The halves of a split panel fill it, their corners are not round.
 */
@customField("formsey-panel")
export class PanelField extends Field<PanelFieldDefinition, { [key: string]: any }> {
  static container = true

  protected layoutController: LayoutController = new LayoutController(this)

  constructor() {
    super()
    this.addController(this.layoutController)
  }

  render() {
    if (this.definition) {
      const { icon, label, fields, layout } = this.definition
      const { inner, outer, background } = boxStyles(this.layoutController)
      const corners = (this.layoutController.layout as BoxLayout | undefined)?.border || this.matches("fs-splitter>div>*") ? "" : "border-radius:var(--formsey-border-radius, 4px)"
      return html`<div class=${background ? "colored" : ""} style="${outer};${corners};${background}">${icon || label ? html`<header>${resolveIcon(icon)}${label}</header>` : undefined}
    <div class="panel" style=${inner}>${createField({ library: this.library, context: this.context, settings: this.settings, definition: { type: "form", fields, layout, deferLayout: true } as FormDefinition, value: this.value, parentPath: this.path(), errors: this.errors, changeHandler: this.nestedChanged, inputHandler: this.nestedChanged, clickHandler: this.clicked, invalidHandler: this.invalid })}</div></div>`
    }
  }
}

getLibrary("native").registerField("panel", "formsey-panel", "@formsey/fields-native/PanelField", {
  nestedFields: (definition: FormDefinition) => definition.fields
})
