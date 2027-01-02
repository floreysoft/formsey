import { PropertyValues } from "lit";
import { property, query } from "lit/decorators.js";
import { FieldChangeEvent, FieldClickEvent, FieldInputEvent } from './Events';
import { Field, type FieldState } from './Field';
import type { FieldDefinition, FormDefinition } from './FieldDefinitions';
import { isFormDefinition, removeDeletedFields } from './FormField';
import { InvalidErrors, InvalidEvent } from './InvalidEvent';
import { clone, getPath, setPath, splitPath } from './Paths';
import { customField, findComponent, getDefaultLibrary, getLibrary } from "./Registry";
import { HiddenValues } from "./Rules";

/** Reads a value from nested data using a path like `"a.b[0].c"`. */
export const get = getPath

/** Writes a value into nested data using a path like `"a.b[0].c"`. */
export const set = setPath

/**
 * `<formsey-form>`: the entry point for applications.
 *
 * Renders a {@link FormDefinition} using the `styledForm` component of the
 * library, which provides the theme and the native `<form>` element.
 *
 * ```html
 * <formsey-form></formsey-form>
 * <script type="module">
 *   import '@formsey/fields-native'
 *   const form = document.querySelector('formsey-form')
 *   form.definition = { type: "form", fields: [{ type: "string", name: "name", label: "Name" }] }
 *   form.addEventListener('change', e => console.log(e.detail.name, form.value))
 * </script>
 * ```
 *
 * `library` can be replaced at any time, e.g. by a list the user chooses the look
 * from. The form keeps its value, its errors and the visible tabs and pages.
 *
 * @fires load - once the definition has been rendered for the first time
 * @fires change - {@link FieldChangeEvent}; `detail.name` is the path of the changed field, `detail.value` the value of the form
 * @fires input - {@link FieldInputEvent}, while the user is editing
 * @fires click - {@link FieldClickEvent} when a named button has been clicked
 * @fires invalid - {@link InvalidEvent} with all errors found by a validation
 * @fires submit - when a valid form is submitted; `detail.value` is the value. Cancel it to prevent the native submit
 * @fires reset - when the form has been reset to the value set by the application
 */
@customField("formsey-form")
export class Form extends Field<FieldDefinition, any> {
  static container = true

  /** Loads `{ library, definition, value, settings }` as JSON. Properties that are already set win. */
  async fetchDefinition(url: string) {
    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Cannot load form definition from ${url}: ${response.status} ${response.statusText}`)
      }
      const data = await response.json();
      if (url !== this._src && this._src) {
        // Another definition has been requested in the meantime
        return
      }
      this.library = this.library || (data.library ? getLibrary(data.library) : undefined)
      this.definition = this.definition || data.definition
      this.value = this.value || data.value
      this.settings = this.settings || data.settings
    } catch (reason: any) {
      console.error(reason.message)
    }
  }

  /** URL to load the definition (and optionally library, value and settings) from. */
  @property()
  set src(url: string | undefined) {
    this._src = url
    if (url) {
      this.fetchDefinition(url);
    }
  }

  get src(): string | undefined {
    return this._src
  }

  /** Target of the native form submit. */
  @property()
  target: "_blank" | "_parent" | "_self" | "_top" | undefined

  /**
   * URL the native form is submitted to. Without it nothing is sent, the
   * application handles the `submit` event instead.
   */
  @property()
  action: string | undefined

  /** HTTP method of the native form submit. */
  @property()
  method: "GET" | "POST" | undefined

  /**
   * If set, the value of the root field becomes the value of the form as is,
   * instead of being stored under the name of the field.
   */
  @property({ type: Boolean })
  anonymous: boolean | undefined

  @query('form')
  nativeForm: HTMLFormElement | undefined

  /** False for the styled form, which is nested in the form of the application. */
  protected root = true

  private _src: string | undefined
  private _loaded = false
  private _invalidPending = false
  private _initialValue: any
  private _ownValue: any
  private _hiddenValues = new HiddenValues(path => this.dropErrors(path, true))
  private _fieldContext: any
  /** The states of the fields of the previous library, until those of the new one are rendered. */
  private _states: Map<string, FieldState> | undefined
  /** Fields the user has changed. Those of a new library must not apply their defaults again. */
  private readonly _touchedPaths = new Set<string>()
  /** Fields that have got their value from the default of their definition and follow its changes. */
  private readonly _defaultPaths = new Set<string>()

  constructor() {
    super()
    this.addEventListener("reset", () => {
      if (this.root) {
        this.reset()
      }
    })
    this.addEventListener("submit", e => {
      if (this.root && e instanceof CustomEvent) {
        e.detail.value = this.value
      }
    })
  }

  /** The path belongs to the field rendered for the definition. */
  protected get ownsPath(): boolean {
    return false
  }

  /** The field rendered for the definition. */
  get form(): Field<any, any> | undefined {
    return this.nestedFields()[0]
  }

  protected shouldUpdate(changedProperties?: PropertyValues): boolean {
    return super.shouldUpdate(changedProperties) || typeof this.definition === "undefined"
  }

  protected applyDefault() {
    // The default belongs to the field rendered for the definition
  }

  protected willUpdate(changedProperties: PropertyValues) {
    const previousLibrary = changedProperties.get("library")
    if (this.root && previousLibrary && previousLibrary !== this.library && !this._states) {
      this.saveStates()
    }
    if (this.root && changedProperties.has("value") && this.value !== this._ownValue) {
      // The application has set a new value: start over
      this._ownValue = this.value
      this._initialValue = clone(this.value)
      this._hiddenValues.forget()
      this.untouch()
    }
    if (this.root) {
      if (changedProperties.has("value") || changedProperties.has("definition")) {
        this.value = this._ownValue = this.withoutHidden(this.value)
      }
      if (changedProperties.has("context") || !this._fieldContext) {
        this._fieldContext = { ...this.context, hiddenValues: this._hiddenValues, touchedPaths: this._touchedPaths, defaultPaths: this._defaultPaths }
      }
    }
    this.errors = this.errors || new InvalidErrors()
  }

  render() {
    if (!this.definition) {
      return
    }
    const definition = { ...this.definition } as FormDefinition
    for (const key of ["action", "method", "target"] as const) {
      if (this[key] !== undefined) {
        (<any>definition)[key] = this[key]
      }
    }
    const value = this.definition.name && !this.anonymous ? this.value?.[this.definition.name] : this.value
    return findComponent("styledForm", this.library)?.template({ library: this.library, context: this._fieldContext, settings: this.settings, definition, value, parentPath: this.parentPath, errors: this.errors, clickHandler: this.clicked, changeHandler: this.changed, inputHandler: this.inputted, invalidHandler: this.invalid })
  }

  updated(changedProperties: PropertyValues) {
    if (this._states && changedProperties.has("library")) {
      this.restoreStates()
    }
    if (!this._loaded && this.definition) {
      this._loaded = true;
      this.dispatchEvent(new CustomEvent('load', { detail: { definition: this.definition, value: this.value, library: this.library, settings: this.settings } }))
    }
  }

  private saveStates() {
    this._states = new Map()
    for (const [key, field] of statefulFields(this)) {
      const state = field.saveState()
      this._states.set(key, state)
      if (state.touched) {
        this._touchedPaths.add(field.path())
      }
    }
  }

  private async restoreStates() {
    await this.updateComplete
    const states = this._states
    this._states = undefined
    this._touchedPaths.clear()
    for (const [key, field] of statefulFields(this)) {
      const state = states?.get(key)
      if (state) {
        field.restoreState(state)
      }
    }
  }

  public untouch() {
    this._touchedPaths?.clear()
    this._defaultPaths?.clear()
    this._states?.forEach(state => state.touched = false)
    super.untouch()
  }

  /** Reads a part of the value, e.g. `getValue("address.city")`. */
  public getValue(path: string): any {
    return getPath(this.value, path);
  }

  /** Changes a part of the value and re-renders the form. */
  public setValue(path: string, value: any): any {
    const copy = clone(this.value) || {}
    setPath(copy, path, value);
    this.setOwnValue(copy)
  }

  /** Returns a part of the definition, e.g. `getField("0.label")` for the label of the first field. */
  public getField(path: string): any {
    return getPath((<FormDefinition>this.definition)?.fields || this.definition, path)
  }

  /** Changes a part of the definition and re-renders the form. */
  public setField(path: string, value: any): any {
    if (this.definition) {
      const segments = splitPath(path)
      // Copy only what changes: definitions may contain templates, which cannot be cloned
      const update = (data: any, i: number): any => {
        if (i == segments.length) {
          return value
        }
        const copy = Array.isArray(data) ? [...data] : { ...data }
        copy[segments[i]] = update(data?.[segments[i]], i + 1)
        return copy
      }
      this.definition = isFormDefinition(this.definition) ?
        { ...this.definition, fields: update(this.definition.fields, 0) } as FormDefinition :
        update(this.definition, 0)
    }
  }

  /** Restores the value last set by the application and removes all errors. */
  public reset() {
    this.errors?.clear()
    this._hiddenValues.forget()
    this.setOwnValue(clone(this._initialValue))
    this.untouch()
    this.clearErrors(this)
    this.dispatchEvent(new FieldChangeEvent(this.path(), this.value, true))
  }

  private clearErrors(field: Field<any, any>) {
    field.valid = true
    field.report = false
    field.nestedFields().forEach(nested => this.clearErrors(nested))
  }

  public validate(report: boolean, path?: string) {
    this.errors?.clear()
    return super.validate(report, path)
  }

  /** Validates the form, shows the errors and moves the focus to the first invalid field. */
  public reportValidity(path?: string): boolean {
    const valid = super.reportValidity(path)
    if (!valid && this.root) {
      this.focusFirstError()
    }
    return valid
  }

  /** Moves the focus to the first field with an error. */
  public focusFirstError(): boolean {
    const firstError = this.errors?.keys().next().value
    return firstError !== undefined && this.focusField(firstError)
  }

  /** Shows errors determined by the application, e.g. on the server, by field path. */
  public setCustomValidity(customErrors: InvalidErrors) {
    super.setCustomValidity(customErrors)
    if (this.root) {
      this.errors = new InvalidErrors(this.errors)
    }
  }

  protected clicked(e: FieldClickEvent) {
    if (e instanceof CustomEvent) {
      e.stopPropagation()
      if (e.detail?.name) {
        this.dispatchEvent(new FieldClickEvent(e.detail.name, e.detail.value, true, e.closeable, e));
      }
    }
  }

  protected inputted(e: Event) {
    this.applyEvent(e)
    this.dispatchEvent(new FieldInputEvent((<FieldInputEvent<any>>e).detail?.name, this.value, true));
  }

  protected changed(e: Event) {
    this.applyEvent(e)
    this.dispatchEvent(new FieldChangeEvent((<FieldChangeEvent<any>>e).detail?.name, this.value, true));
  }

  protected applyEvent(e: Event) {
    e.stopPropagation()
    const { name, value } = (<FieldChangeEvent<any>>e).detail
    let newValue = value
    if (!this.anonymous && name) {
      newValue = { ...this.value, [splitPath(name)[0]]: value }
    }
    if (this.library && !this.anonymous && isFormDefinition(this.definition) && !this.definition.name) {
      newValue = removeDeletedFields(this.library.components, this.definition, newValue)
    }
    this.setOwnValue(newValue, true)
  }

  private setOwnValue(value: any, entered = false) {
    this.value = this._ownValue = this.root ? this.withoutHidden(value, entered) : value
  }

  /** The value without the entries of fields that are hidden by a rule. */
  private withoutHidden(value: any, entered = false): any {
    const definition = this.anonymous && this.definition?.name ? { ...this.definition, name: undefined } : this.definition
    return definition ? this._hiddenValues.apply(definition, value, this.library || getDefaultLibrary(), this.context?.scopes, this.parentPath, entered) : value
  }

  /** Collects the invalid events of all fields of one validation run into a single event. */
  protected invalid(e: InvalidEvent) {
    e.stopPropagation()
    const errors = e.detail
    if (!this._invalidPending) {
      this._invalidPending = true
      setTimeout(() => {
        this._invalidPending = false
        this.errors = new InvalidErrors(errors)
        if (errors.size > 0) {
          this.dispatchEvent(new InvalidEvent(new InvalidErrors(errors), true))
        }
      }, 0)
    }
  }
}


/** The fields of a form that can hand over their state, by type and path. Fields without a name have the path of their parent, so they are numbered. */
function statefulFields(form: Form): Map<string, Field<any, any>> {
  const fields = new Map<string, Field<any, any>>()
  const collect = (parent: Field<any, any>) => {
    for (const field of parent.nestedFields()) {
      const name = `${field.definition?.type}:${field.path()}`
      let key = name
      for (let i = 1; fields.has(key); i++) {
        key = `${name}#${i}`
      }
      // A field of another copy of Formsey may be older
      if (typeof field.saveState == "function") {
        fields.set(key, field)
      }
      collect(field)
    }
  }
  collect(form)
  return fields
}
