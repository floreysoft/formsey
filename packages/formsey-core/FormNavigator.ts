import { css, html, LitElement, TemplateResult } from "lit";
import { property } from "lit/decorators.js";
import { classMap } from 'lit/directives/class-map.js';
import type { FieldDefinition, FormDefinition, InputFieldDefinition, TableFieldDefinition } from "./FieldDefinitions";
import { InvalidErrors } from "./InvalidEvent";
import { joinPath } from "./Paths";
import { toRecords } from "./PlainValues";
import { Components, customField, findComponent, translate } from "./Registry";
import { resolveRules, RuleScope } from "./Rules";

interface FieldInfo {
  definition: FieldDefinition
  filled: boolean
  required: boolean
  path: string
}

/** A field or, for containers, the group of the nested fields. */
type Entry = FieldInfo | Entry[]

/**
 * `<formsey-form-navigator>`: shows one dot per focusable field of a form
 * (filled, required, invalid, focused) plus buttons to jump to the previous or
 * next error and required field.
 *
 * It is not connected to a form automatically. Pass `definition`, `value`,
 * `errors` and `focusedPath` from the events of the form and call
 * `form.focusField(e.detail)` when it fires `focusField`.
 *
 * @fires focusField - `detail` is the path of the field that should receive the focus
 */
@customField("formsey-form-navigator")
export class FormNavigator extends LitElement {
  /** Components used to look up nested fields. Defaults to all registered libraries. */
  @property({ attribute: false })
  components: Components | undefined

  @property({ type: Object })
  definition: FieldDefinition | undefined

  @property({ type: Object, hasChanged() { return true } })
  value: any

  @property({ attribute: false, hasChanged() { return true } })
  errors: InvalidErrors = new InvalidErrors()

  @property()
  focusedPath: string | undefined

  static get styles() {
    return css`
    :host {
      display: grid;
      grid-template-columns: auto max-content;
      align-items: center;
    }
    .dots {
      overflow-x: auto;
      scrollbar-width: none;
      line-height: 0;
    }
    .nav {
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: .5em;
    }
    .fieldset {
      display: flex;
      flex-direction: row;
      align-items: center;
      line-height: 1em;
    }
    .fieldset .fieldset {
      background-color: #00000011;
      border-radius: 2em;
      padding: 0;
      margin-right: 4px;
    }
    .dots::-webkit-scrollbar {
      width: 0;
      height: 0;
    }
    .dot {
      cursor: pointer;
      width: 1.5em;
      height: 1.5em;
      min-width: 1.5em;
      padding: 0;
      border-radius: 50%;
      background-color: #a0a0a0;
      margin: .1em;
      border: 1px solid transparent;
      transition: all .2s ease-out;
      transform: scale(.65);
    }
    .filled {
      background-color: green;
    }
    .focused, .dot:focus-visible {
      transform: scale(1);
    }
    .required:not(.filled) {
      background-color: orange;
    }
    .invalid, .invalid.required {
      background-color: red;
    }
    .requiredFields {
      background-color: orange;
      color: black;
      border-radius: 3px;
      padding: 3px;
    }
    button {
      border: none;
      border-radius: 1em;
    }
    `
  }

  render() {
    const entries = this.definition ? this.collect(this.definition, this.value, "") : []
    const fields = (<unknown[]>entries).flat(Infinity) as FieldInfo[]
    const required = fields.filter(field => field.required)
    const errors = [...this.errors?.keys() || []]
    return html`<div class="dots">${this.renderEntries(entries)}</div>
    <div class="nav">
      <div class="allFields" title=${translate("formsey.navigator.fields", { filled: this.countFilled(fields), total: fields.length })}>${this.countFilled(fields)} / ${fields.length}</div>
      <div class="requiredFields" title=${translate("formsey.navigator.required", { filled: this.countFilled(required), total: required.length })}>${this.countFilled(required)} / ${required.length}
        ${this.renderButtons("Required", required.map(field => field.path))}
      </div>
      <div class="errors">${errors.length > 0 ? translate("formsey.navigator.errors", { count: errors.length }) : translate("formsey.navigator.noErrors")}
        ${this.renderButtons("Error", errors)}
      </div>
    </div>`
  }

  private renderButtons(type: "Required" | "Error", paths: string[]) {
    const index = paths.indexOf(this.focusedPath || "")
    const button = (direction: "previous" | "next", target: number, symbol: string) => {
      const label = translate(`formsey.navigator.${direction}${type}`)
      return html`<button type="button" id="${direction}${type}" title=${label} aria-label=${label} ?disabled=${target < 0 || target >= paths.length} @click=${() => this.focusPath(paths[target])}>${symbol}</button>`
    }
    return html`${button("previous", index - 1, "‹")}${button("next", index + 1, "›")}`
  }

  private renderEntries(entries: Entry[]): TemplateResult {
    return html`<div class="fieldset">${entries.map(entry => {
      if (Array.isArray(entry)) {
        return this.renderEntries(entry)
      }
      const { definition, filled, required, path } = entry
      const label = typeof definition.label == "string" ? definition.label : definition.name || path
      return html`<button type="button" class=${classMap({ dot: true, filled, required, invalid: !!this.errors?.has(path), focused: this.focusedPath == path })} title=${label} aria-label=${label} @click=${() => this.focusPath(path)}></button>`
    })}</div>`
  }

  private countFilled(fields: FieldInfo[]) {
    return fields.filter(field => field.filled).length
  }

  private focusPath(path: string) {
    this.focusedPath = path
    this.dispatchEvent(new CustomEvent('focusField', { detail: path }))
  }

  /** Collects the fields of a definition. `value` is the value of the enclosing form. */
  private collect(field: FieldDefinition, parentValue: any, parentPath: string, scopes: RuleScope[] = []): Entry[] {
    const definition = resolveRules(field, scopes)
    if (!definition) {
      return []
    }
    const component = definition.type ? this.components?.[definition.type] || findComponent(definition.type) : undefined
    const path = joinPath(parentPath, definition.name)
    const value = definition.name ? parentValue?.[definition.name] : parentValue
    const info: FieldInfo = {
      definition, path, required: !!(<InputFieldDefinition>definition).required,
      filled: value !== undefined && value !== null && value !== "" && value !== false && !(Array.isArray(value) && value.length == 0)
    }
    if (!component?.nestedFields) {
      return definition.name && component?.focusable !== false ? [info] : []
    }
    const nested = (nestedValue: any, nestedPath: string) => component.nestedFields!(definition, nestedValue)?.map((field, i, fields) => this.collect(field, nestedValue, nestedPath, [{ fields, value: nestedValue }, ...scopes])).filter(entries => entries.length > 0).map(entries => entries.length == 1 ? entries[0] : entries) || []
    switch (definition.type) {
      case "table":
        // Selecting is a single task, the rows are not counted
        return definition.name && (<TableFieldDefinition>definition).mode == "readonly" && (<TableFieldDefinition>definition).selectable ? [{ ...info, filled: !!value?.selections?.length }] : []
      case "repeatingSection":
        return Array.isArray(value) ? toRecords(value, definition as FormDefinition).map((entry, i) => nested(entry, `${path}[${i}]`)) : []
      case "optionalSection":
        return [value !== undefined ? [info, ...nested(value, path)] : info]
      default:
        return [nested(value, path)]
    }
  }
}
