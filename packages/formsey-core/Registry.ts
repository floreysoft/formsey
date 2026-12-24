import { TemplateResult } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { html as staticHtml, unsafeStatic } from 'lit/static-html.js';
import type { FieldChangeEvent, FieldClickEvent, FieldInputEvent } from './Events';
import type { DataSource, FieldDefinition, FormDefinition, IconReference } from './FieldDefinitions';
import { drawIcon, isIconDrawing } from './icons';
import type { InvalidErrors, InvalidEvent } from './InvalidEvent';
import type { Layout } from './Layouts';
import { MESSAGES } from './Messages';
import { getPath } from './Paths';

/**
 * The registry is the global lookup for everything that is pluggable: component
 * libraries, icons, layout formatters, editors and translations. It lives on
 * `window.__formsey` so that separately loaded bundles share one instance.
 */

/** Reads a value from nested data using a path like `"a.b[0].c"`. */
export const resolve = getPath

/**
 * Class decorator that registers a custom element. Unlike the decorator of Lit
 * it keeps the existing element if the name is already taken, because Formsey
 * bundles may be loaded more than once on a page.
 */
export function customField(tag: string) {
  return (constructor: any) => {
    if (customElements.get(tag)) {
      console.warn(`<${tag}> is already registered, keeping the existing element. Is Formsey loaded twice?`)
    } else {
      customElements.define(tag, constructor)
    }
  }
}

/**
 * Everything a component template needs to render a field: the definition, the
 * value and the event handlers of the parent.
 */
export interface Resources<D extends FieldDefinition, V> {
  id?: string
  library?: Library
  definition?: D
  context?: any
  settings?: Settings
  value?: V
  parentPath?: string
  errors?: InvalidErrors
  inputHandler?: (e: FieldInputEvent<any>) => void
  changeHandler?: (e: FieldChangeEvent<any>) => void
  clickHandler?: (e: FieldClickEvent) => void
  invalidHandler?: (e: InvalidEvent) => void
}

/**
 * A field type of a library.
 *
 * - `importPath`: module(s) that define the custom element
 * - `template`: creates the template that renders the field
 * - `focusable`: false for fields that cannot receive focus (default: true)
 * - `nestedFields`: returns the fields contained in a container field
 * - `valueFields`: returns the fields the value has entries of, if there are more than the `nestedFields` that are shown
 * - `valueKeys`: keys the field adds to its value besides its nested fields
 * - `migrateDefinition` / `migrateValue`: upgrade data saved by older versions
 */
export interface Component<D extends FieldDefinition, V> {
  importPath: string | string[],
  template: (resources: Resources<D, V>) => TemplateResult
  renderer?: string,
  module?: string,
  focusable?: boolean
  nestedFields?: (definition: D, value: V) => FieldDefinition[]
  valueFields?: (definition: D, value: V) => FieldDefinition[]
  valueKeys?: string[]
  migrateDefinition?(from: number, definition: D) : D
  migrateValue?(from: number, value: V) : V
}

export interface Components {
  [index: string]: Component<any, any>
}

/**
 * Creates the default template of a component: renders the custom element
 * `tag` and hands over all resources.
 */
export function fieldTemplate(tag: string): (resources: Resources<any, any>) => TemplateResult {
  const name = unsafeStatic(tag)
  return ({ id, library, context, settings, definition, value, parentPath, errors, changeHandler, inputHandler, clickHandler, invalidHandler }) =>
    staticHtml`<${name} id=${ifDefined(id)} .library=${library} .settings=${settings} .definition=${definition} .context=${context} .value=${value} .parentPath=${parentPath} .errors=${errors} @change=${changeHandler} @input=${inputHandler} @click=${clickHandler} @invalid=${invalidHandler}></${name}>`
}

/** Library specific settings, e.g. the theme of a form. */
export type Settings = { [key: string]: any }

/**
 * A set of components that render field definitions with a common look and
 * feel, e.g. "native", "material" or "vaadin".
 */
export class Library {
  components: Components = {}
  icon?: TemplateResult
  displayName?: string
  settingsEditor?: FieldDefinition
  defaultSettings?: Settings
  onSettingsChanged?: (settings: Settings) => Settings
  themeColor?: (settings: Settings) => string
  backgroundColor?: (settings: Settings) => string

  /** Registers the component that renders fields of the given type. */
  registerComponent<D extends FieldDefinition, V>(type: string, component: Component<D, V>) {
    this.components[type] = { focusable: true, ...component }
  }

  /**
   * Registers a custom element as the component for the given type.
   *
   * @param importPath - module that defines the element
   */
  registerField(type: string, tag: string, importPath: string | string[], options?: Partial<Component<any, any>>) {
    this.registerComponent(type, { importPath, template: fieldTemplate(tag), ...options })
  }
}

export interface Libraries {
  [index: string]: Library
}

export type EditValueTransformer = (value: any, context: any) => any

/** Form used by the form designer to edit the definition of a field type. */
export interface Editor extends FormDefinition  {
  title: string
  icon: TemplateResult
  interaction?: string
  transformIn?: EditValueTransformer
  transformOut?: EditValueTransformer
  summary?: (definition: FieldDefinition) => TemplateResult
  prepareFieldsForLayout?: (context: any) => FieldDefinition[]
  prepareDefaultLayout?: (context: any) => Layout
  buttonClicked?: (event: FieldClickEvent, value: any, context: any) => any
}

export interface FormEditor extends Editor, FormDefinition { }

export interface LayoutEditor extends Editor {
  parentFields?: FieldDefinition[]
  isMatching(layout: Layout): boolean
}

export interface Editors {
  [index: string]: Editor
}

/** Group of field types shown in the palette of the form designer. */
export interface Category {
  name: string
  displayName: string
  types: string[];
  icon?: TemplateResult
}

export type Categories = Category[]

export interface Icons {
  [index: string]: TemplateResult
}

/**
 * Translates a {@link Layout} into inline CSS.
 *
 * - `containerStyle`: style of the element that contains the fields
 * - `fieldStyle`: style of the wrapper of a single field
 * - `outerBoxStyle` / `innerBoxStyle`: margin, shadow, border and padding
 * - `backgroundStyle` / `elevationStyle`: background color and elevation overlay
 */
export interface Formatter {
  innerBoxStyle?(layout?: Layout, ...context: any): string
  outerBoxStyle?(layout?: Layout, ...context: any): string
  backgroundStyle?(layout?: Layout, ...context: any): string
  elevationStyle?(layout?: Layout, ...context: any): string
  containerStyle?(layout?: Layout, ...context: any): string
  fieldStyle?(layout?: Layout, ...context: any): string
  backgroundStyle?(layout?: Layout, ...context: any): string
}

export type Formatters = { [index: string]: Formatter }

/** Returns a page wide unique element id. */
export function getUniqueElementId(): string {
  let counter = (window as any)['__formseyElementId'] as number
  if (typeof counter === "undefined") {
    counter = 0;
  }
  counter++;
  (window as any)['__formseyElementId'] = counter
  return "__fel-" + counter
}

/** All registered libraries by name. */
export function getLibraries(): Libraries {
  return getRegistry("libraries")
}

/** Returns the library with the given name and creates it if it does not exist yet. */
export function getLibrary(name: string): Library {
  const libraries = getLibraries()
  let library = libraries[name]
  if (typeof library === "undefined") {
    library = new Library()
    libraries[name] = library
  }
  return library
}

/** The library that has been registered first, used by fields without an explicit library. */
export function getDefaultLibrary(): Library | undefined {
  let libraries = getLibraries()
  if (typeof libraries != "undefined") {
    let avaliableLibraries = Object.values(libraries)
    if (avaliableLibraries.length == 0) {
      return undefined;
    } else {
      return avaliableLibraries[0]
    }
  }
  return undefined
}

/**
 * Returns the component for a field type: the one of the given library or, if
 * that library does not provide the type, of any other registered library.
 */
export function findComponent(type: string, library?: Library): Component<any, any> | undefined {
  return library?.components[type] || Object.values(getLibraries()).find(other => other.components[type])?.components[type]
}

function getRegistry(name: string, init?: any): any {
  let registries = (window as any)['__formsey']
  if (typeof registries === "undefined") {
    registries = {} as Object
    (window as any)['__formsey'] = registries
  }
  let registry = registries[name]
  if (typeof registries[name] === "undefined") {
    registry = init || {}
    registries[name] = registry
  }
  return registry
}

function get<T>(registry: string, name: string): T {
  return getRegistry(registry)[name]
}

function register<T>(registry: string, name: string, item: T) {
  getRegistry(registry)[name] = item
}

export function getEditors(): Editors {
  return getRegistry("editors")
}

/** Returns the editor for a field type. Editors may be registered as factories that receive the context. */
export function getEditor(name: string, context?: any): Editor | undefined {
  const editor = get("editors", name)
  if (typeof editor == "function") {
    return editor(context)
  }
  return editor as Editor
}

/** Registers the form used to edit definitions of the given field type. */
export function registerEditor(name: string, editor: Editor | ((context: any) => Editor)) {
  register("editors", name, editor)
}

export function getRendererEditors(): { [key: string]: Editor | undefined } {
  return getRegistry("rendererEditors")
}

export function getRendererEditor(name: string): Editor | undefined {
  return get("rendererEditors", name)
}

export function registerRendererEditor(name: string, rendererEditor: Editor) {
  register("rendererEditors", name, rendererEditor)
}

export function getCategories(): Categories {
  return getRegistry("categories", [])
}

export function getCategory(name: string): Category | null {
  for (let category of getCategories()) {
    if (category.name == name) {
      return category
    }
  }
  return null
}

export function addCategory(category: Category) {
  getCategories().push(category)
}

export function getIcons(): Icons {
  return getRegistry("icons")
}

/** Returns a registered icon, e.g. `getIcon("Plus")`. */
export function getIcon(name: string): TemplateResult | undefined {
  return get("icons", name)
}

/** Resolves the `icon` of a definition: the name of a registered icon, the value of a field of the type `icon` or a template. */
export function resolveIcon(icon?: IconReference): TemplateResult | undefined {
  return typeof icon == "string" ? getIcon(icon) : isIconDrawing(icon) ? drawIcon(icon.path) : icon
}

/** Registers an icon. Definitions refer to icons by name. */
export function registerIcon(name: string, template: TemplateResult) {
  register("icons", name, template)
}

/** Returns the data source with the given name. */
export function getDataSource(name: string): DataSource | undefined {
  return get("dataSources", name)
}

/**
 * Registers a function that loads records, e.g. for the field type
 * `table`. Definitions refer to it by name, so that they stay plain JSON.
 */
export function registerDataSource(name: string, source: DataSource) {
  register("dataSources", name, source)
}

export function getFormatters(): Formatters {
  return getRegistry("formatters", {})
}

/** Returns the formatter that implements the layout with the given name. */
export function getFormatter(name: string): Formatter | undefined {
  return get("formatters", name)
}

/** Registers the formatter for a layout, e.g. "columns", "areas", "flex" or "table". */
export function registerFormatter(name: string, formatter: Formatter) {
  register("formatters", name, formatter)
}

/** Sets the language used by {@link translate}, e.g. "de" or "de-AT". */
export function setLanguage(lang: string) {
  (window as any)['__lang'] = lang
}

/** The language set with {@link setLanguage}, the language of the page or "en". */
export function getLanguage(): string {
  return (window as any)['__lang'] || document.documentElement.lang || "en"
}

export type Value = string | number;
export type Values = { [key: string]: Value };
export type Messages = { [key: string]: any };

/**
 * Looks up a message for the current language and replaces `{placeholders}`.
 * Messages registered with {@link registerMessages} win over the built-in ones
 * (key `formsey`, see Messages.ts for the languages). Falls back to the base language, then
 * to English and finally to the path itself.
 */
export function translate(path: string, values?: Values): string {
  const lang = getLanguage()
  for (const candidate of [lang, lang.split("-")[0], "en"]) {
    const message = getPath(getMessages(candidate), path) ?? getPath(MESSAGES[candidate], path)
    if (typeof message === "string") {
      return message.replace(/\{(\w+)\}/g, (placeholder, key) => String(values?.[key] ?? placeholder))
    }
  }
  return path
}

export function getMessages(lang: string): Messages | undefined {
  return get("messages", lang)
}

/** Registers the messages for a locale and replaces those registered before. */
export function registerMessages(locale: string, messages: Messages) {
  register("messages", locale, messages)
}

/**
 * Name of the grid area of a field: its name or, for unnamed fields, its type
 * followed by the index among the fields of the same type (e.g. `title0`).
 */
export function area(field: FieldDefinition, fields: FieldDefinition[]): string {
  let area = field.name || ""
  if (area == "") {
    let typeCounter = 0
    area = field.type || ""
    fields.forEach(formField => {
      if (field === formField) {
        area += typeCounter
      }
      if (formField.type === field.type) {
        typeCounter++
      }
    })
  }
  return area
}