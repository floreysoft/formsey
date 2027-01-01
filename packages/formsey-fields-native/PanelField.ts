import { createField, customField, Field, FormDefinition, getLibrary, LayoutController, PanelFieldDefinition, resolveIcon } from '@formsey/core';
import { html } from "lit";
import { boxStyles } from './helpers';

/**
 * `<formsey-panel>`, field type `panel`: A nested form with a header showing
 * an icon and the label.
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
      return html`<div class=${background ? "colored" : ""} style="${outer};${background}">${icon || label ? html`<header>${resolveIcon(icon)}${label}</header>` : undefined}
    <div class="panel" style=${inner}>${createField({ library: this.library, context: this.context, settings: this.settings, definition: { type: "form", fields, layout, deferLayout: true } as FormDefinition, value: this.value, parentPath: this.path(), errors: this.errors, changeHandler: this.nestedChanged, inputHandler: this.nestedChanged, clickHandler: this.clicked, invalidHandler: this.invalid })}</div></div>`
    }
  }
}

getLibrary("native").registerField("panel", "formsey-panel", "@formsey/fields-native/PanelField", {
  nestedFields: (definition: FormDefinition) => definition.fields
})
