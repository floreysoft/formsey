import { clone, createField, customField, FieldChangeEvent, FieldDefinition, FormDefinition, getFormatter, getLibrary, joinPath, LabeledField, LayoutController, ListFieldDefinition, SelectableSectionFieldDefinition, Selection } from '@formsey/core';
import { html } from "lit";
import { appear, boxStyles, optionValue, resize } from './helpers';
import './SelectField';

const DEFAULT_KEY = "selected"

/**
 * `<formsey-selectable-section>`, field type `selectableSection`: A selection
 * control that switches between several nested forms. The selected value is
 * stored under `key` next to the values of the nested form.
 */
@customField("formsey-selectable-section")
export class SelectableSectionField extends LabeledField<SelectableSectionFieldDefinition, { [key: string]: any }> {
  static container = true
  static group = true

  protected layoutController: LayoutController = new LayoutController(this)

  constructor() {
    super()
    this.addController(this.layoutController)
  }

  private get key(): string {
    return this.definition?.key || DEFAULT_KEY
  }

  private get selection(): Selection | undefined {
    return this.definition?.selections?.find(selection => optionValue(selection) === this.value?.[this.key])
  }

  /** The first selection is active until the user chooses another one. */
  protected applyDefault() {
    super.applyDefault()
    const first = this.definition?.selections?.[0]
    if (first && this.value?.[this.key] === undefined) {
      this.value = { ...clone(first.default), ...this.value, [this.key]: optionValue(first) }
      this.publish()
    }
  }

  render() {
    if (!this.definition) return
    const { inner, outer, background, elevation } = boxStyles(this.layoutController)
    const layout = this.layoutController.layout
    const container = layout ? getFormatter(layout.formatter)?.containerStyle?.(layout, this.definition) || "" : ""
    const selection = this.selection
    const value = selection?.name ? this.value?.[selection.name] : this.value
    const form = selection?.fields ? html`<div class="form">${createField({ library: this.library, context: this.context, settings: this.settings, definition: { type: "form", name: selection.name, fields: selection.fields, layout: selection.layout } as FormDefinition, value, parentPath: this.path(), errors: this.errors, changeHandler: this.nestedChanged, inputHandler: this.nestedChanged, clickHandler: this.clicked, invalidHandler: this.invalid })}</div>` : undefined
    return html`<section class="ffg" style="${inner};${outer};${container};${background}">${super.render()}${form}<div class="fbg" style=${elevation}></div></section>`;
  }

  renderField() {
    const { selections, control, disabled, readonly, label } = this.definition!
    const options = selections?.map(selection => ({ label: selection.label, value: optionValue(selection), icon: selection.icon }))
    return createField({ library: this.library, context: this.context, settings: this.settings, definition: { type: control || "select", name: this.key, ariaLabel: typeof label == "string" ? label : this.accessibleName, options, disabled, readonly } as ListFieldDefinition, value: this.value?.[this.key], parentPath: this.path(), errors: this.errors, changeHandler: this.selectionChanged, inputHandler: this.selectionChanged, invalidHandler: this.invalid })
  }

  protected async selectionChanged(e: FieldChangeEvent<string>) {
    e.stopPropagation()
    const value = e.detail.value
    const selection = this.definition?.selections.find(selection => optionValue(selection) === value)
    if (selection && value !== this.value?.[this.key]) {
      const section = this.renderRoot.querySelector<HTMLElement>(":scope>section")
      const height = section?.offsetHeight
      this.dropErrors(this.path())
      // A named section starts over, otherwise the values belong to the enclosing form
      this.value = { ...this.definition?.name ? undefined : this.value, ...clone(selection.default), [this.key]: value }
      this.publish()
      await this.updateComplete
      if (section && height !== undefined) {
        resize(section, height)
        appear(section.querySelector(":scope>.form"))
      }
    }
  }

  private publish() {
    if (this.definition?.name) {
      this.dispatchEvent(new FieldChangeEvent(this.path(), this.value))
    } else {
      this.dispatchEvent(new FieldChangeEvent(joinPath(this.path(), this.key), this.value?.[this.key]))
      const defaults = this.selection?.default
      for (const name in defaults) {
        this.dispatchEvent(new FieldChangeEvent(joinPath(this.path(), name), this.value?.[name]))
      }
    }
  }
}

getLibrary("native").registerField("selectableSection", "formsey-selectable-section", "@formsey/fields-native/SelectableSectionField", {
  nestedFields: (definition: SelectableSectionFieldDefinition, value: any) => {
    const key = definition.key || DEFAULT_KEY
    const fields: FieldDefinition[] = [{ name: key, type: "string" }]
    // The first selection is active as long as the value does not contain one
    const selection = value?.[key] === undefined ? definition.selections?.[0] : definition.selections?.find(selection => optionValue(selection) === value[key])
    if (selection?.name) {
      fields.push({ ...selection, type: "form" })
    } else if (selection?.fields) {
      fields.push(...selection.fields)
    }
    return fields
  }
})
