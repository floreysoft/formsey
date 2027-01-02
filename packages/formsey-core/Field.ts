import { LitElement, PropertyValues, TemplateResult } from "lit";
import { property } from "lit/decorators.js";
import { FieldBlurEvent, FieldChangeEvent, FieldClickEvent, FieldFocusEvent, FieldInputEvent } from './Events';
import type { FieldDefinition, FormDefinition, InputFieldDefinition } from './FieldDefinitions';
import { InvalidError, InvalidErrors, InvalidEvent } from './InvalidEvent';
import { clone, containsPath, joinPath, relativePath, splitPath } from './Paths';
import { findComponent, getDefaultLibrary, Library, Resources, Settings } from './Registry';
import { resolveRules } from './Rules';

const isSame = (a: unknown, b: unknown) => a === b || !!a && !!b && typeof a == "object" && typeof b == "object" && JSON.stringify(a) == JSON.stringify(b)

/**
 * Creates the template for a field definition.
 *
 * Looks up the component registered for `definition.type` in
 * `resources.library` and falls back to all other registered libraries, so a
 * library only needs to provide the types it wants to override.
 *
 * Rules of the definition are replaced by their results.
 *
 * @returns the template, or `undefined` if the field is hidden or no library knows the type
 * @throws if the definition has no type
 */
export const createField = (resources: Resources<FieldDefinition, any>): TemplateResult | undefined => {
  if (!resources.definition?.type) {
    throw Error("Cannot create field as type is undefined")
  }
  const definition = resolveRules(resources.definition, resources.context?.scopes)
  if (!definition) {
    return undefined
  }
  const component = findComponent(resources.definition.type, resources.library)
  if (!component) {
    console.error(`Your form is using a field of type=${resources.definition.type} but no matching component has been registered in any library!`);
  }
  return component?.template(definition === resources.definition ? resources : { ...resources, definition })
}

const FOCUSABLE = 'input:not([disabled]):not([type="hidden"]):not([tabindex="-1"]), textarea:not([disabled]), select:not([disabled]), button:not([disabled]):not([tabindex="-1"]), [tabindex="0"]'

/** What a field knows besides its definition and its value, see {@link Field.saveState}. */
export interface FieldState {
  /** The user has changed the value. */
  touched?: boolean
  /** The error is shown. */
  failed?: boolean
  customErrors?: InvalidErrors
  /** Tabs and pages: the visible one. */
  selectedIndex?: number
}

/** Works for fields of another copy of Formsey as well, where `instanceof` fails. */
function isField(element: Element): element is Field<any, any> {
  return typeof (<any>element).reportValidity === "function" && typeof (<any>element).path === "function"
}

/**
 * Base class of all fields.
 *
 * A field renders one {@link FieldDefinition} and holds the matching value.
 * Fields render into light DOM by default (see {@link Field.shadowDom}), so the
 * styles of the enclosing styled form apply to them.
 *
 * Fields that contain other fields set {@link Field.container}. Validation,
 * custom errors and focus handling are then passed on to the nested fields.
 *
 * @typeParam T - type of the field definition
 * @typeParam V - type of the value
 *
 * @fires change - {@link FieldChangeEvent} when the value has been committed
 * @fires input - {@link FieldInputEvent} while the value is being edited
 * @fires invalid - {@link InvalidEvent} when validation fails
 */
export class Field<T extends FieldDefinition, V> extends LitElement {
  /** Component library used to render nested fields. Defaults to the first registered library. */
  @property({ attribute: false })
  library: Library | undefined

  /** Library specific settings, e.g. theme colors. Defaults to the settings of the default library. */
  @property({ attribute: false })
  settings: Settings | undefined

  /** Describes what to render. Nothing is rendered until a definition is set. */
  @property({ type: Object })
  definition: T | undefined

  /** Current value. Initialised with `definition.default` if undefined. */
  @property({ type: Object })
  value: V | undefined

  /** Arbitrary data handed down to all nested fields, e.g. the value of the enclosing form. */
  @property({ attribute: false })
  context: any

  /** Path of the enclosing field. See {@link Field.path}. */
  @property()
  parentPath: string | undefined

  /** Result of the last validation. */
  @property({ type: Boolean })
  valid: boolean = true

  /** True if the last validation was triggered by `reportValidity()`, i.e. errors should be shown. */
  @property({ type: Boolean })
  report: boolean = false

  /** Errors of the whole form. Each field picks its own entry using its path. */
  @property({ attribute: false })
  errors: InvalidErrors | undefined

  /** Errors set by the application via {@link Field.setCustomValidity}. */
  @property({ attribute: false })
  customErrors: InvalidErrors | undefined

  /** Set to true in a subclass to render into a shadow root instead of light DOM. */
  static shadowDom = false

  /** Set to true in a subclass that contains other fields with values of their own. */
  static container = false

  /** Path for which the user has changed the value, so that the default is not applied again. */
  private _touchedPath: string | undefined

  /** Path for which the value is the default of the definition. Those with a name are also in `context.defaultPaths`. */
  private _defaultPath: string | undefined

  /** True if this field itself is invalid, false if only fields nested in it are. */
  private _failed = false

  /**
   * Path of this field within the form value, e.g. `"address.city"` or `"guests[0].name"`.
   * Unnamed fields share the path of their parent.
   */
  public path(): string {
    return joinPath(this.parentPath, this.definition?.name)
  }

  /** The error to display for this field, if any. */
  public get error(): InvalidError | undefined {
    return this._failed && this.report ? this.errors?.get(this.path()) : undefined
  }

  /** The fields directly nested in this one, in document order. */
  public nestedFields(): Field<any, any>[] {
    const fields: Field<any, any>[] = []
    const collect = (parent: Element | DocumentFragment) => {
      // Much faster than going through `children`, and tables have thousands of elements
      for (let child = parent.firstElementChild; child; child = child.nextElementSibling) {
        if (isField(child)) {
          fields.push(child)
        } else {
          collect(child)
        }
      }
    }
    collect(this.renderRoot as Element | DocumentFragment ?? this)
    return fields
  }

  /** Finds the field with the given path in this field and everything nested in it. */
  public findField(path: string): Field<any, any> | undefined {
    if (!containsPath(this.path(), path)) {
      return undefined
    }
    if (this.isContainer && !(path === this.path() && this.definition?.name && this.ownsPath)) {
      // Unnamed fields share the path of their parent, but the field with the name is the one to find
      for (const child of this.nestedFields()) {
        const found = child.findField(path)
        if (found) {
          return found
        }
      }
    }
    return this.path() === path ? this : undefined
  }

  /** Removes the errors set via {@link Field.setCustomValidity}. */
  public clearCustomValidity() {
    if (this.ownsPath && this.customErrors?.has(this.path())) {
      this.clearError()
      this.valid = true
    }
    this.customErrors = undefined
    if (this.isContainer) {
      this.nestedFields().forEach(field => field.clearCustomValidity())
    }
  }

  /**
   * Marks fields as invalid from the outside, e.g. with errors returned by a
   * server. The errors are shown immediately. An error disappears when the user
   * changes the field.
   */
  public setCustomValidity(customErrors: InvalidErrors) {
    this.clearCustomValidity()
    this.customErrors = customErrors
    const error = customErrors.get(this.path())
    if (this.isContainer) {
      this.nestedFields().forEach(field => field.setCustomValidity(customErrors))
    }
    if (error && this.ownsPath) {
      this.errors = this.errors || new InvalidErrors()
      this.errors.set(this.path(), error)
      this._failed = true
      this.report = true
      this.valid = false
      this.requestUpdate()
    }
  }

  /**
   * Validates the field and shows validation errors to the user.
   * @returns true if the field and all fields nested in it are valid
   */
  public reportValidity(path?: string): boolean {
    return this.runValidation(true, path)
  }

  /**
   * Validates the field without showing errors (invalid events are still fired).
   * @returns true if the field and all fields nested in it are valid
   */
  public checkValidity(path?: string): boolean {
    return this.runValidation(false, path)
  }

  private runValidation(report: boolean, path?: string) {
    this.report = report
    this.clearError()
    let valid = this.validate(report, path)
    const error = this.ownsPath ? this.customErrors?.get(this.path()) : undefined
    if (error) {
      this.fail(error.validityMessage, error.validityState, true)
      valid = false
    }
    if (!valid && !this.isContainer) {
      this._failed = true
    }
    this.valid = valid
    return valid
  }

  /** Removes the error of this field, but not those of nested fields. */
  private clearError() {
    if (this._failed) {
      this._failed = false
      this.errors?.delete(this.path())
      this.requestUpdate()
    }
  }

  /** Forgets the errors of nested fields that have been removed. */
  protected dropErrors(path: string, all = false) {
    for (const key of [...this.errors?.keys() || []]) {
      if ((all || key !== this.path()) && containsPath(path, key)) {
        this.errors!.delete(key)
      }
    }
  }

  /** Forgets the entries of hidden fields below a path, because it belongs to something else now. */
  protected dropHidden(path: string) {
    this.context?.hiddenValues?.forget(path)
  }

  /** What has to be handed over to the field that takes the place of this one if the form gets another library. */
  public saveState(): FieldState {
    const { report, customErrors } = this
    return { touched: this._touchedPath !== undefined && this._touchedPath === this.path(), failed: this._failed && report, customErrors }
  }

  /** Continues where the field left off that was in this place before. */
  public restoreState({ touched, failed, customErrors }: FieldState) {
    if (touched) {
      this._touchedPath = this.path()
    }
    this.customErrors = customErrors
    if (failed && this.ownsPath && this.errors?.has(this.path())) {
      this._failed = true
      this.report = true
      this.valid = false
    }
    // Containers mark the errors of the fields in them
    this.requestUpdate()
  }

  /** Resolves once all nested fields have been rendered as well. */
  protected async getUpdateComplete(): Promise<boolean> {
    const result = await super.getUpdateComplete()
    await Promise.all(this.nestedFields().map(field => field.updateComplete))
    return result
  }

  /** False for containers without a name, which share the path of their parent. */
  protected get ownsPath(): boolean {
    return !this.isContainer || !!this.definition?.name
  }

  /**
   * Performs the actual validation. Overridden by fields that can be invalid,
   * which call {@link Field.fail} to publish the error.
   * @param report - true if errors should be shown to the user
   */
  public validate(report: boolean, path?: string): boolean {
    return this.isContainer ? this.validateNested(report) : true
  }

  /** Validates all nested fields. Does not stop at the first error, so that all errors are found. */
  protected validateNested(report: boolean): boolean {
    let valid = true
    for (const field of this.nestedFields()) {
      valid = (report ? field.reportValidity() : field.checkValidity()) && valid
    }
    return valid
  }

  /** Publishes an error for this field. `customValidity` of the definition replaces the message. */
  protected fail(message: string, validityState: any = {}, custom = false) {
    this.errors = this.errors || new InvalidErrors()
    this._failed = true
    this.errors.set(this.path(), new InvalidError(!custom && (<InputFieldDefinition>this.definition)?.customValidity || message, custom, validityState))
    this.dispatchEvent(new InvalidEvent(this.errors))
  }

  /**
   * Moves the focus to this field or, for containers, to the nested field with the given path.
   * @returns true if a control has been focused
   */
  public focusField(path: string = this.path()): boolean {
    if (!this.isContainer) {
      return this.focusControl()
    }
    for (const field of this.nestedFields()) {
      if (field.findField(path) && field.focusField(path)) {
        return true
      }
    }
    // The path of the container itself: focus its first control
    return path === this.path() && this.nestedFields().some(field => field.focusField(field.path()))
  }

  /** Focuses the control of this field. */
  protected focusControl(): boolean {
    const control = this.renderRoot?.querySelector<HTMLElement>(FOCUSABLE)
    control?.focus()
    return !!control
  }

  /** Forgets that the user has changed the field, so that defaults are applied again. */
  public untouch() {
    this._touchedPath = undefined
    this._defaultPath = undefined
    this.nestedFields().forEach(field => field.untouch())
  }

  protected get isContainer(): boolean {
    return (this.constructor as typeof Field).container
  }

  protected createRenderRoot(): HTMLElement | DocumentFragment {
    return (this.constructor as typeof Field).shadowDom ? super.createRenderRoot() : this
  }

  /**
   * Blocks rendering until a definition and a library are available and applies
   * the default value from the definition.
   */
  protected shouldUpdate(changedProperties?: PropertyValues): boolean {
    if (typeof this.definition === "undefined") {
      return false
    }
    this.followDefault(changedProperties?.get("definition"))
    this.applyDefault()
    this.library = this.library || getDefaultLibrary()
    this.settings = this.settings || getDefaultLibrary()?.defaultSettings
    return typeof this.library !== "undefined"
  }

  private get touched(): boolean {
    return this._touchedPath === this.path() || !!this.context?.touchedPaths?.has(this.path())
  }

  /** Gives up the default of the previous definition if there is another one now, e.g. while a form is designed. */
  private followDefault(previous?: FieldDefinition) {
    const before = previous?.default, path = this.path()
    if (before === undefined || this.touched || isSame(before, this.definition?.default)) return
    if (this._defaultPath !== path && !(this.definition?.name && this.context?.defaultPaths?.has(path)) || !isSame(before, this.value)) return
    this.value = undefined
    if (this.definition?.name && this.definition.default === undefined) {
      this.dispatchEvent(new FieldChangeEvent(path, this.value))
    }
  }

  /** Uses `default` of the definition as value until the user has changed the field. */
  protected applyDefault() {
    if (typeof this.value === "undefined" && typeof this.definition?.default !== "undefined" && !this.touched) {
      this.value = clone(this.definition.default) as V;
      this._defaultPath = this.path()
      if (this.definition.name) {
        this.context?.defaultPaths?.add(this.path())
        this.dispatchEvent(new FieldChangeEvent(this.path(), this.value))
      }
    }
  }

  /** Commits a value entered by the user and dispatches a {@link FieldChangeEvent}. */
  protected commit(value: V | undefined) {
    this.value = value
    this.edited()
    this.dispatchEvent(new FieldChangeEvent(this.path(), this.value))
    this.revalidate()
  }

  /** Takes over a value while the user is editing and dispatches a {@link FieldInputEvent}. */
  protected edit(value: V | undefined) {
    this.value = value
    this.edited()
    this.dispatchEvent(new FieldInputEvent(this.path(), this.value))
    this.revalidate()
  }

  private edited() {
    this._touchedPath = this.path()
    if (this.customErrors?.has(this.path())) {
      this.customErrors = undefined
    }
  }

  /** Once an error is shown, it disappears as soon as the user has corrected the field. */
  protected revalidate() {
    if (!this._failed) {
      return
    }
    if (this.isContainer) {
      // Nested fields keep their state, e.g. those of an entry that has just been added
      this.clearError()
    } else if (this.report) {
      this.updateComplete.then(() => {
        if (this.isConnected && this.reportValidity() && this.errors) {
          // Everything that lists the errors has to know that this one is gone
          this.dispatchEvent(new InvalidEvent(this.errors))
        }
      })
    }
  }

  /** Handler for native change events: takes over the value and dispatches a {@link FieldChangeEvent}. */
  protected changed(e: Event) {
    e.stopPropagation()
    this.applyEvent(e)
    this.commit(this.value)
  }

  /** Handler for native input events: takes over the value and dispatches a {@link FieldInputEvent}. */
  protected inputted(e: Event) {
    e.stopPropagation()
    this.applyEvent(e)
    this.edit(this.value)
  }

  /** Copies the value of the event target into this field. */
  protected applyEvent(e: Event) {
    const value = (<HTMLInputElement>e.currentTarget)?.value as any
    if (this.value !== value) {
      this.value = value;
    }
  }

  /**
   * Containers: merges the change of a nested field into the value and passes
   * the event on. Containers without a name do not add a level to the value and
   * only pass the event on.
   */
  protected nestedChanged(e: FieldChangeEvent<any> | FieldInputEvent<any>) {
    if (!e.detail?.name) {
      return
    }
    e.stopPropagation()
    let value = e.detail.value
    if (this.definition?.name) {
      const key = splitPath(relativePath(this.path(), e.detail.name))[0]
      if (key) {
        this.value = this.cleanValue({ ...this.value, [key]: value } as V)
      }
      value = this.value
    }
    this.passOn(e, value)
  }

  /** Containers: tells the form that a nested field has changed. Takes over what the rules have changed in the value. */
  protected passOn(e: FieldChangeEvent<any> | FieldInputEvent<any>, value: any) {
    const change = () => { this.dispatchEvent(e.type == "input" ? new FieldInputEvent(e.detail.name, value) : new FieldChangeEvent(e.detail.name, value)) }
    const hiddenValues = this.context?.hiddenValues
    if (this.definition?.name && hiddenValues) {
      this.value = hiddenValues.correct(this.path(), this.value, change)
    } else {
      change()
    }
  }

  /** Containers: removes what does not belong to the value anymore after the change of a nested field. */
  protected cleanValue(value: V): V {
    return value
  }

  /** Re-dispatches a click of a nested field. Native clicks are left alone. */
  protected clicked(e: FieldClickEvent) {
    if (e instanceof CustomEvent) {
      e.stopPropagation()
      this.dispatchEvent(new FieldClickEvent(e.detail?.name, e.detail?.value, e.bubbles, e.closeable, e));
    }
  }

  /** Translates a native focus event into a {@link FieldFocusEvent} carrying the path. */
  protected focused(e: Event) {
    e.stopPropagation()
    this.dispatchEvent(new FieldFocusEvent(this.path()));
  }

  /** Translates a native blur event into a {@link FieldBlurEvent} carrying the path. */
  protected blurred(e: Event) {
    e.stopPropagation()
    this.dispatchEvent(new FieldBlurEvent(this.path()));
  }

  /** Passes the errors of a nested field on to the parent. */
  protected invalid(e: InvalidEvent) {
    e.stopPropagation()
    if (e.detail instanceof Map) {
      this.dispatchEvent(new InvalidEvent(e.detail));
    }
  }
}

/**
 * Base class for fields that are composed of a nested form generated from
 * their definition, e.g. name or address fields.
 */
export abstract class CompoundField<T extends FieldDefinition, V> extends Field<T, V> {
  static container = true

  /** Creates the definitions of the nested fields. */
  protected abstract createFields(): FieldDefinition[]

  protected render(): TemplateResult | undefined {
    const definition = { type: "form", label: this.definition?.label, helpText: this.definition?.helpText, fields: this.createFields() } as FormDefinition
    return createField({ library: this.library, context: this.context, settings: this.settings, definition, value: this.value, parentPath: this.path(), errors: this.errors, changeHandler: this.nestedChanged, inputHandler: this.nestedChanged, clickHandler: this.clicked, invalidHandler: this.invalid })
  }

  /** Adds a text field to `fields` if `include` is true. */
  protected includeOptionalField(fields: FieldDefinition[], include: boolean | undefined, name: string, label: string, autocomplete: InputFieldDefinition["autocomplete"]) {
    if (include) {
      fields.push({ type: "string", name, label, autocomplete } as InputFieldDefinition)
    }
  }
}
