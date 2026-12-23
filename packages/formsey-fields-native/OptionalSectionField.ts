import { CheckboxFieldDefinition, createField, customField, Field, FieldChangeEvent, FormDefinition, getLibrary, joinPath, LayoutController, OptionalSectionFieldDefinition } from '@formsey/core';
import { html } from "lit";
import { state } from "lit/decorators.js";
import './CheckboxField';
import { appear, boxStyles, resize } from './helpers';
import './SwitchField';

const DEFAULT_KEY = "on"

/**
 * `<formsey-optional-section>`, field type `optionalSection`: A checkbox or
 * switch that reveals a nested form. A section with a name only has a value
 * while it is switched on, unless there is another form for `off`: then the value
 * contains the state.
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

  private get key(): string {
    return this.definition?.key || DEFAULT_KEY
  }

  /** Whether the nested form is shown. */
  public get on(): boolean {
    if (this.definition?.off && this.value?.[this.key] !== undefined) {
      return !!this.value[this.key]
    }
    if (this.definition?.name && !this.definition.off) {
      return this.value !== undefined && this.value !== null
    }
    return this.switched ?? !!this.definition?.fields?.some(field => field.name && this.value?.[field.name] !== undefined)
  }

  /** With a form for `off` the value always contains the state. */
  protected applyDefault() {
    super.applyDefault()
    if (this.definition?.off && this.value?.[this.key] === undefined) {
      this.store({ ...this.value }, this.on)
    }
  }

  render() {
    if (this.definition) {
      const { control, label, controlLabel, helpText, helpTextFormat, ariaLabel, disabled, readonly, required, customValidity, off } = this.definition
      const { fields, layout } = this.on || !off ? this.definition : off
      const { inner, outer, background, elevation } = boxStyles(this.layoutController)
      return html`<section style="${inner};${outer};${background}"><div class="fbg" style=${elevation}></div>${createField({ library: this.library, context: this.context, settings: this.settings, definition: { type: control || "checkbox", label, controlLabel, helpText, helpTextFormat, ariaLabel, disabled, readonly, required, customValidity } as CheckboxFieldDefinition, value: this.on, parentPath: this.path(), errors: this.errors, changeHandler: this.toggled, inputHandler: stop, invalidHandler: this.invalid })}
    ${this.on || off?.fields?.length ? html`<div class="form">${createField({ library: this.library, context: this.context, settings: this.settings, definition: { type: "form", fields, layout, deferLayout: true } as FormDefinition, value: this.value, parentPath: this.path(), errors: this.errors, changeHandler: this.nestedChanged, inputHandler: this.nestedChanged, clickHandler: this.clicked, invalidHandler: this.invalid })}</div>` : undefined}</section>`
    }
  }

  protected async toggled(e: FieldChangeEvent<boolean>) {
    e.stopPropagation()
    const section = this.renderRoot.querySelector<HTMLElement>(":scope>section")
    const height = section?.offsetHeight
    const on = !!e.detail.value
    if (!on || this.definition?.off) {
      this.dropErrors(this.path())
    }
    if (this.definition?.off) {
      // A named section starts over, otherwise the values belong to the enclosing form
      this.store(this.definition.name ? {} : { ...this.value }, on)
    } else if (this.definition?.name) {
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

  /** Stores the state next to the values. */
  private store(value: { [key: string]: any }, on: boolean) {
    this.value = { ...value, [this.key]: on }
    this.dispatchEvent(this.definition?.name ? new FieldChangeEvent(this.path(), this.value) : new FieldChangeEvent(joinPath(this.path(), this.key), on))
  }
}

function stop(e: Event) {
  e.stopPropagation()
}

getLibrary("native").registerField("optionalSection", "formsey-optional-section", "@formsey/fields-native/OptionalSectionField", {
  nestedFields: (definition: OptionalSectionFieldDefinition, value: any) => {
    const { fields = [], off, key = DEFAULT_KEY } = definition
    if (!off) {
      return fields
    }
    // Without a state the values decide which form is shown
    const on = value?.[key]
    return [{ type: "checkbox", name: key }, ...on === undefined || on ? fields : [], ...on ? [] : off.fields || []]
  }
})
