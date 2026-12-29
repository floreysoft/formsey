import { html, nothing, PropertyValues, TemplateResult } from "lit";
import { ifDefined } from 'lit/directives/if-defined.js';
import { ColumnDividers } from './ColumnDividers';
import type { FieldChangeEvent, FieldInputEvent } from './Events';
import { createField } from './Field';
import type { FieldDefinition, FormDefinition } from './FieldDefinitions';
import { LabeledField } from "./LabeledField";
import { LayoutController } from "./LayoutController";
import type { AreasLayout, Layout } from "./Layouts";
import { area, Components, customField, fieldTemplate, findComponent, getFormatter, getLibrary, Library, Resources } from './Registry';
import { RowAlignment } from './RowAlignment';
import { isVisible, withScope } from './Rules';

export { DEFAULT_BREAKPOINTS, SUPPORTED_BREAKPOINTS } from './Layouts';

/** Type guard: true if the definition contains nested fields. */
export function isFormDefinition(definition?: FieldDefinition): definition is FormDefinition {
  return (<any>definition)?.['fields'] !== undefined;
}

/**
 * Returns a copy of the value that only contains entries for fields that exist
 * in the definition, so values of removed fields do not linger.
 */
export function removeDeletedFields(components: Components, definition: FormDefinition, value: { [key: string]: any }) {
  if (definition?.fields && value) {
    const newValue = {}
    addDefinedFields(components, definition.fields, value, newValue)
    // Forms that edit definitions keep the type of the edited field in the value
    const keys = ["type", ...(definition.type && (components[definition.type] || findComponent(definition.type))?.valueKeys || [])]
    keys.forEach(key => addMemberValueIfPresent(key, newValue, value))
    return newValue
  } else {
    return value
  }
}

/** Fields without a name only get the value of the enclosing form if they have nested fields. */
function isContainer(field: FieldDefinition, library?: Library): boolean {
  return !!field.type && !!findComponent(field.type, library)?.nestedFields
}

function addDefinedFields(components: Components, fields: FieldDefinition[], value: { [key: string]: any }, newValue: { [key: string]: any }) {
  for (const field of fields) {
    if (field.name) {
      addMemberValueIfPresent(field.name, newValue, value)
    } else if (field.type) {
      // Unnamed containers do not add a level to the value: keep the values of their fields
      const component = components[field.type] || findComponent(field.type)
      component?.valueKeys?.forEach(key => addMemberValueIfPresent(key, newValue, value))
      const nestedFields = (component?.valueFields || component?.nestedFields)?.(field, value)
      if (nestedFields) {
        addDefinedFields(components, nestedFields, value, newValue)
      }
    }
  }
}

function addMemberValueIfPresent(name: string, newValue: { [key: string]: any }, value: { [key: string]: any }) {
  if (typeof value[name] != "undefined") {
    newValue[name] = value[name]
  }
}

/** The layout without the rows that only consist of hidden fields, which would leave a gap. */
function withoutHidden(layout: Layout | undefined, hidden: string[]): Layout | undefined {
  if (layout?.formatter != "areas" || !hidden.length) {
    return layout
  }
  const areas = (<AreasLayout>layout).areas?.filter(row => {
    const names = row.split(/\s+/).filter(name => name && name != ".")
    return !names.length || names.some(name => !hidden.includes(name))
  })
  return { ...layout, areas } as AreasLayout
}

/**
 * `<formsey-form-field>`: a container that renders a list of fields using a
 * responsive layout. Its value is an object with one entry per named field.
 * A form without a name does not add a level to the value, its fields are
 * "lifted" into the value of the parent.
 *
 * CSS classes used in the markup: `ffg` grid container, `fff` field wrapper,
 * `fbg` background/elevation layer, `fdv` divider between resizable columns.
 */
@customField("formsey-form-field")
export class FormField<D extends FormDefinition, V extends { [key: string]: any }> extends LabeledField<D, V> {
  static container = true
  static group = true

  /** Fields are only rendered with a definition. */
  declare definition: D

  protected layoutController = new LayoutController(this)
  /** The user has changed the value, the context still has the one before until the parent has been rendered. */
  private outdated = false
  private readonly grid = () => this.renderRoot.querySelector<HTMLElement>(":scope>.lfw>section>.ffg, :scope>section>.ffg")
  private dividers = new ColumnDividers(this, this.grid)

  constructor() {
    super()
    this.addController(this.layoutController)
    this.addController(new RowAlignment(this, this.grid))
  }

  protected willUpdate(changedProperties: PropertyValues) {
    super.willUpdate(changedProperties)
    if (changedProperties.has("context")) {
      this.outdated = false
    }
    if (this.library && this.definition && this.value && (changedProperties.has("value") || changedProperties.has("definition"))) {
      this.value = removeDeletedFields(this.library.components, this.definition, this.value) as V
    }
  }

  renderField(): TemplateResult | undefined {
    const templates: (TemplateResult | typeof nothing)[] = []
    const hidden: TemplateResult[] = []
    const invisible: string[] = []
    this.layoutController.updateLayout(this.definition?.layout)
    const layout = this.dividers.apply(this.layoutController.layout)
    const formatter = layout?.formatter ? getFormatter(layout.formatter) : undefined
    const fields = this.definition?.fields || []
    const context = this.outdated ? withCurrentValue(this.context, fields, this.value) : this.context
    fields.forEach((field, index) => {
      if (!isVisible(field.visible, context?.scopes)) {
        // The other fields keep their elements
        templates.push(nothing)
        invisible.push(area(field, fields))
        return
      }
      const value = field.name ? this.value?.[field.name] : isContainer(field, this.library) ? this.value : undefined
      const fieldTemplate = createField({ library: this.library, context, settings: this.settings, definition: field, value, parentPath: this.path(), errors: this.errors, changeHandler: this.changed, inputHandler: this.changed, clickHandler: this.clicked, invalidHandler: this.invalid })
      if (fieldTemplate) {
        if (field.type == "hidden") {
          hidden.push(fieldTemplate)
        } else {
          templates.push(html`<div class='fff' style="${ifDefined(formatter?.fieldStyle?.(layout, field, fields, index - invisible.length))}">${fieldTemplate}</div>`)
        }
      }
    })
    const boxStyle = !this.definition?.deferLayout ? `${formatter?.outerBoxStyle?.(layout) || ""};${formatter?.innerBoxStyle?.(layout) || ""};${formatter?.backgroundStyle?.(layout) || ""};` : ""
    const style = `${boxStyle}${formatter?.containerStyle?.(withoutHidden(layout, invisible), this.definition) || ""}`
    return html`<section role=${ifDefined(this.labelledBy ? "group" : undefined)} aria-labelledby=${ifDefined(this.labelledBy)} aria-describedby=${ifDefined(this.labelledBy ? this.describedBy : undefined)}>
      <div class="ffg" style="${style}">${!this.definition?.deferLayout && formatter?.backgroundStyle ? html`<div class="fbg" style=${formatter?.elevationStyle?.(layout) || ""}></div>` : undefined}${templates}${this.dividers.render(withoutHidden(this.layoutController.layout, invisible))}</div>${hidden}
    </section>`
  }

  /** Notifies the parent about a layout change if the parent applies the box layout (`deferLayout`). */
  public layoutChanged(layout: Layout) {
    if (this.definition?.deferLayout) {
      this.dispatchEvent(new CustomEvent('layoutChanged', { bubbles: true, composed: true, detail: layout }))
    }
  }

  /** A change can hide other fields, e.g. those of the previous selection of a section without a name. */
  protected cleanValue(value: V): V {
    return this.library && this.definition ? removeDeletedFields(this.library.components, this.definition, value) as V : value
  }

  /** Merges the change of a nested field into the value and passes the event on. */
  protected changed(e: FieldChangeEvent<any> | FieldInputEvent<any>) {
    // Without a name it is the value of the parent
    this.outdated = !!this.definition?.name
    this.nestedChanged(e)
  }
}

/**
 * Replaces the values of the innermost form in the context. Otherwise fields that have just been hidden
 * would be rendered once more without their values, and their defaults would replace them.
 */
function withCurrentValue(context: any, fields: FieldDefinition[], value: any): any {
  return { ...withScope({ ...context, scopes: context?.scopes?.slice(1) }, fields, value), enclosingForm: value }
}

const template = fieldTemplate("formsey-form-field")
getLibrary("native").registerComponent("form", {
  importPath: "@formsey/core/FormField",
  template: (resources: Resources<any, any>) => template({ ...resources, context: { ...withScope(resources.context, resources.definition?.fields, resources.value), enclosingForm: resources.value } }),
  nestedFields: (definition: FieldDefinition) => (<FormDefinition>definition).fields
})
