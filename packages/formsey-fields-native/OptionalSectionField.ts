import { CheckboxFieldDefinition, createField, customField, Field, FieldChangeEvent, FormDefinition, getLibrary, LayoutController, OptionalSectionFieldDefinition } from '@formsey/core';
import { html } from "lit";
import { state } from "lit/decorators.js";
import './CheckboxField';
import { appear, boxStyles, resize } from './helpers';
import './SwitchField';

/**
 * `<formsey-optional-section>`, field type `optionalSection`: A checkbox or
 * switch that reveals a nested form. A section with a name only has a value
 * while it is switched on.
 */
@customField("formsey-optional-section")
export class OptionalSectionField extends Field<OptionalSectionFieldDefinition, { [key: string]: any }> {
  static container = true

  /** State of a section without a name, set as soon as the user has decided. */
  @state()
  private switched: boolean | undefined

  protected layoutController: LayoutController = new LayoutController(this)

  constructor() {
    super()
    this.addController(this.layoutController)
  }

  /** Whether the nested form is shown. */
  public get on(): boolean {
    if (this.definition?.name) {
      return this.value !== undefined && this.value !== null
    }
    return this.switched ?? !!this.definition?.fields?.some(field => field.name && this.value?.[field.name] !== undefined)
  }

  render() {
    if (this.definition) {
      const { control, label, controlLabel, helpText, ariaLabel, disabled, readonly, required, customValidity, fields, layout } = this.definition
      const { inner, outer, background, elevation } = boxStyles(this.layoutController)
      return html`<section style="${inner};${outer};${background}"><div class="fbg" style=${elevation}></div>${createField({ library: this.library, context: this.context, settings: this.settings, definition: { type: control || "checkbox", label, controlLabel, helpText, ariaLabel, disabled, readonly, required, customValidity } as CheckboxFieldDefinition, value: this.on, parentPath: this.path(), errors: this.errors, changeHandler: this.toggled, inputHandler: stop, invalidHandler: this.invalid })}
    ${this.on ? html`<div class="form">${createField({ library: this.library, context: this.context, settings: this.settings, definition: { type: "form", fields, layout, deferLayout: true } as FormDefinition, value: this.value, parentPath: this.path(), errors: this.errors, changeHandler: this.nestedChanged, inputHandler: this.nestedChanged, clickHandler: this.clicked, invalidHandler: this.invalid })}</div>` : undefined}</section>`
    }
  }

  protected async toggled(e: FieldChangeEvent<boolean>) {
    e.stopPropagation()
    const section = this.renderRoot.querySelector<HTMLElement>(":scope>section")
    const height = section?.offsetHeight
    const on = !!e.detail.value
    if (!on) {
      this.dropErrors(this.path())
    }
    if (this.definition?.name) {
      this.commit(on ? {} : undefined)
    } else {
      this.switched = on
    }
    await this.updateComplete
    if (section && height !== undefined) {
      resize(section, height)
      appear(section.querySelector(":scope>.form"))
    }
  }
}

function stop(e: Event) {
  e.stopPropagation()
}

getLibrary("native").registerField("optionalSection", "formsey-optional-section", "@formsey/fields-native/OptionalSectionField", {
  nestedFields: (definition: OptionalSectionFieldDefinition) => definition.fields
})
