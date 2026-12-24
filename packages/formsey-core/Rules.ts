import type { FieldDefinition, FormDefinition, Option } from './FieldDefinitions';
import { containsPath, getPath, joinPath, relativePath, splitPath } from './Paths';
import { fromRecords, toRecords } from './PlainValues';
import { findComponent, Library } from './Registry';

/**
 * Rules make a field depend on what the user has entered. They are plain data
 * within the definition, never code:
 *
 * ```json
 * { "type": "text", "name": "body", "visible": { "field": "method", "is": ["POST", "PUT"] } }
 * ```
 *
 * `field` is looked up in the same form, section or row first, then in the
 * enclosing ones. `"address.city"` is a field of a section.
 *
 * - `is`, `isNot`: the value, or a list of values one of which has to match. An unchecked checkbox is `false`
 * - `contains`: a part of a text or one of several selected values
 * - `startsWith`, `endsWith`: the beginning or the end of a text
 * - `above`, `atLeast`, `below`, `atMost`: compare numbers, dates and times. Never true for an empty field
 * - `empty`: `true` if nothing has been entered, `false` if something has been
 * - `all`, `any`: combine rules
 *
 * If a rule has several conditions, all of them have to be true.
 */
export interface Rule {
  field?: string
  is?: RuleValue | RuleValue[]
  isNot?: RuleValue | RuleValue[]
  contains?: string | number
  startsWith?: string
  endsWith?: string
  above?: string | number
  atLeast?: string | number
  below?: string | number
  atMost?: string | number
  empty?: boolean
  all?: Rule[]
  any?: Rule[]
}

export type RuleValue = string | number | boolean | null

/** The values rules can refer to: the fields of a form, section or row together with its value. */
export interface RuleScope {
  fields: FieldDefinition[]
  value: any
}

/** The properties of a field that can be a rule, besides `visible`. */
const FLAGS = ["required", "disabled", "readonly"] as const

/** How often the values are gone through until all rules agree. */
const MAX_PASSES = 50
/** How often a field can be hidden during one run. More often means that its rule depends on the field itself. */
const MAX_HIDDEN = 2

const reported = new WeakSet<object>()

/** Reports a mistake in a definition once, not with each key the user presses. */
function report(origin: object, message: string) {
  if (!reported.has(origin)) {
    reported.add(origin)
    console.error(message)
  }
}

function isEmpty(value: any): boolean {
  return value === undefined || value === null || value === "" || (Array.isArray(value) && value.length == 0)
}

function equals(value: any, expected: RuleValue): boolean {
  if (expected === false) {
    // A checkbox has no value until the user has clicked it
    return value === undefined || value === null || String(value) === "false"
  }
  if (isEmpty(value) || expected === null || expected === "") {
    return isEmpty(value) && (expected === null || expected === "")
  }
  // Some fields store numbers as text
  return typeof value != "object" && String(value) === String(expected)
}

/** Compares numbers as such, everything else as text, which is right for dates and times. */
function compare(value: any, limit: string | number, matches: (order: number) => boolean): boolean {
  if (isEmpty(value) || typeof value == "object") {
    return false
  }
  const a = Number(value), b = Number(limit)
  if (!Number.isNaN(a) && !Number.isNaN(b)) {
    return matches(a - b)
  }
  const text = String(value), other = String(limit)
  return matches(text < other ? -1 : text > other ? 1 : 0)
}

/** The value as text, empty for lists and objects. */
function textOf(value: any): string {
  return isEmpty(value) || typeof value == "object" ? "" : String(value)
}

const list = <T>(value: T | T[]): T[] => Array.isArray(value) ? value : [value]

const OPERATORS: { [operator: string]: (value: any, expected: any) => boolean } = {
  is: (value, expected) => list(expected).some(item => equals(value, item)),
  isNot: (value, expected) => !list(expected).some(item => equals(value, item)),
  contains: (value, expected) => Array.isArray(value) ? value.some(item => equals(item, expected)) : textOf(value).includes(String(expected)),
  startsWith: (value, expected) => textOf(value).startsWith(String(expected)),
  endsWith: (value, expected) => textOf(value).endsWith(String(expected)),
  above: (value, expected) => compare(value, expected, order => order > 0),
  atLeast: (value, expected) => compare(value, expected, order => order >= 0),
  below: (value, expected) => compare(value, expected, order => order < 0),
  atMost: (value, expected) => compare(value, expected, order => order <= 0),
  empty: (value, expected) => isEmpty(value) === !!expected
}

/** The fields a container has values of. */
function contentOf(field: FieldDefinition, value: any, library?: Library): FieldDefinition[] | undefined {
  const component = field.type ? findComponent(field.type, library) : undefined
  return (component?.valueFields || component?.nestedFields)?.(field, value)
}

/** Whether a form has a field with the name, also within a container that does not add a level to the value. */
function defines(fields: FieldDefinition[], value: any, name: string): boolean {
  return fields.some(field => field.name ? field.name === name : defines(contentOf(field, value) || [], value, name))
}

/** The value of a field, searched from the innermost scope to the outermost. */
function lookup(path: string, scopes: RuleScope[]): any {
  const name = splitPath(path)[0]
  const scope = scopes.find(({ fields, value }) => value?.[name] !== undefined || defines(fields, value, name))
  return getPath(scope?.value, path)
}

/**
 * Evaluates a rule.
 * @returns undefined if the rule makes no sense, so that the field behaves as if there was none
 */
export function evaluateRule(rule: Rule, scopes: RuleScope[]): boolean | undefined {
  const { field, all, any, ...conditions } = rule
  const results: boolean[] = []
  const evaluateAll = (rules: Rule[]) => rules.map(rule => evaluateRule(rule, scopes)).filter(result => result !== undefined)
  const everyOf = evaluateAll(all || []), someOf = evaluateAll(any || [])
  if (everyOf.length) {
    results.push(everyOf.every(Boolean))
  }
  if (someOf.length) {
    results.push(someOf.some(Boolean))
  }
  const operators = Object.entries(conditions).filter(([, expected]) => expected !== undefined)
  const unknown = operators.find(([operator]) => !Object.hasOwn(OPERATORS, operator))
  if (unknown || !field != !operators.length) {
    report(rule, `${unknown ? `Unknown condition "${unknown[0]}" in a rule` : "A rule needs a field and a condition"}: ${JSON.stringify(rule)}`)
    return undefined
  }
  if (field) {
    const value = lookup(field, scopes)
    results.push(...operators.map(([operator, expected]) => OPERATORS[operator](value, expected)))
  }
  return results.length ? results.every(Boolean) : undefined
}

function isRule(value: unknown): value is Rule {
  return typeof value == "object" && value !== null
}

/** Whether something with this property is shown. */
export function isVisible(visible: boolean | Rule | undefined, scopes: RuleScope[] = []): boolean {
  return isRule(visible) ? evaluateRule(visible, scopes) !== false : visible !== false
}

/** The options of a field that can be chosen, undefined if none of them has a rule. */
function visibleOptions(field: FieldDefinition, scopes: RuleScope[]): Option[] | undefined {
  const options = (<{ options?: Option[] }>field).options
  return Array.isArray(options) && options.some(option => option?.visible !== undefined) ? options.filter(option => isVisible(option.visible, scopes)) : undefined
}

/** The value without the options that are hidden. */
function withoutHidden(field: FieldDefinition, options: Option[], value: any): any {
  const valueOf = (option: Option) => option.value ?? option.label
  const shown = options.map(valueOf)
  const hidden = (<{ options: Option[] }><unknown>field).options.map(valueOf).filter(option => !shown.includes(option))
  if (Array.isArray(value)) {
    return value.some(item => hidden.includes(item)) ? value.filter(item => !hidden.includes(item)) : value
  }
  return hidden.includes(value) ? undefined : value
}

/** Resolved definitions by result, so that a field only gets another definition if something has changed. */
const resolved = new WeakMap<FieldDefinition, Map<string, FieldDefinition>>()

/**
 * Replaces the rules of a field by their results. Rules of nested fields stay,
 * they are resolved when those are rendered.
 *
 * @returns undefined if the field is hidden
 */
export function resolveRules<D extends FieldDefinition>(field: D, scopes: RuleScope[] = []): D | undefined {
  if (!isVisible(field.visible, scopes)) {
    return undefined
  }
  const flags = FLAGS.filter(flag => isRule((<any>field)[flag]))
  const options = visibleOptions(field, scopes)
  if (!flags.length && !options) {
    return field
  }
  const results = flags.map(flag => !!evaluateRule((<any>field)[flag], scopes))
  const key = JSON.stringify([results, options?.map(option => (<any>field).options.indexOf(option))])
  const definitions = resolved.get(field) || new Map<string, FieldDefinition>()
  resolved.set(field, definitions)
  let definition = definitions.get(key) as any
  if (!definition) {
    definition = { ...field, ...Object.fromEntries(flags.map((flag, i) => [flag, results[i]])) }
    if (options) {
      definition.options = options.map(({ visible, ...option }) => option)
      // A default that cannot be chosen would be set and removed over and over again
      definition.default = withoutHidden(field, options, field.default)
    }
    definitions.set(key, definition)
  }
  return definition
}

/** The context for the fields of a form, section or row. */
export function withScope(context: any, fields: FieldDefinition[] | undefined, value: any): any {
  return { ...context, scopes: [{ fields: fields || [], value }, ...context?.scopes || []] }
}

const withRules = new WeakMap<object, boolean>()

/** Whether a definition contains rules, at any level. */
export function hasRules(definition: any): boolean {
  if (typeof definition != "object" || definition === null || "_$litType$" in definition) {
    return false
  }
  const known = withRules.get(definition)
  if (known !== undefined) {
    return known
  }
  // Also ends the search in data that refers to itself
  withRules.set(definition, false)
  const prototype = Object.getPrototypeOf(definition)
  const result = Array.isArray(definition) ? definition.some(hasRules) :
    (prototype === Object.prototype || prototype === null) && (definition.visible === false || isRule(definition.visible) || FLAGS.some(flag => isRule(definition[flag])) || Object.values(definition).some(hasRules))
  withRules.set(definition, result)
  return result
}

/**
 * Keeps the entries of hidden fields out of the value of a form and brings them
 * back as soon as the fields are shown again.
 */
export class HiddenValues {
  private readonly values = new Map<string, any>()
  /** How often a field has been hidden during one run. */
  private readonly counts = new Map<string, number>()
  /** Fields that hide themselves and have been reported. */
  private readonly endless = new Set<string>()
  /** Entries that must not be replaced during this run. */
  private kept = new Set<string>()
  /** The last value, if entries had to be removed or brought back. */
  private corrected: { path: string, value: any } | undefined

  /** @param hidden - called with the path of each field that has been hidden */
  constructor(private readonly hidden: (path: string) => void = () => { }) { }

  /** Forgets the entries below a path, e.g. because the rows have got other positions. */
  forget(path = "") {
    for (const key of [...this.values.keys()]) {
      if (containsPath(path, key)) {
        this.values.delete(key)
      }
    }
  }

  /**
   * Containers have a value of their own, which would be outdated until the next
   * update: a second event right after the first one would undo the correction.
   *
   * @param path - path of the container
   * @param value - its value
   * @param change - tells the form about the change
   * @returns the value after the form has applied the rules
   */
  correct(path: string, value: any, change: () => void): any {
    this.corrected = undefined
    change()
    const corrected = this.corrected as { path: string, value: any } | undefined
    return corrected && containsPath(corrected.path, path) ? getPath(corrected.value, relativePath(corrected.path, path)) ?? value : value
  }

  /**
   * @param field - the definition the value belongs to, usually a form
   * @param outer - what the rules can refer to besides the value
   * @param path - path of the value
   * @param entered - the value comes from the fields. What has been hidden before keeps its entry then: only the
   *   default of a field that is about to disappear can replace it
   * @returns the value itself if nothing has changed
   */
  apply(field: FieldDefinition, value: any, library?: Library, outer: RuleScope[] = [], path = "", entered = false): any {
    if (!hasRules(field)) {
      return value
    }
    this.counts.clear()
    this.kept = new Set(entered ? this.values.keys() : [])
    const before = value
    // A field that has been hidden or shown can change the result of other rules
    for (let pass = 0; pass < MAX_PASSES; pass++) {
      const next = this.applyLevel([field], value, path, library, outer)
      if (next === value) {
        break
      }
      value = next
    }
    this.corrected = value === before ? undefined : { path, value }
    return value
  }

  /** Goes through the fields whose values are entries of the same object. */
  private applyLevel(fields: FieldDefinition[], value: any, path: string, library: Library | undefined, outer: RuleScope[]): any {
    const scopes = [{ fields, value }, ...outer]
    const shown = new Map<string, FieldDefinition | undefined>()
    const hidden = new Map<string, () => boolean>()
    const tables: FieldDefinition[] = []
    const collect = (fields: FieldDefinition[], parentVisible: () => boolean) => {
      for (const field of fields) {
        const check = () => parentVisible() && isVisible(field.visible, scopes)
        const visible = check()
        const add = (name: string, field?: FieldDefinition) => visible ? shown.set(name, field) : hidden.set(name, check)
        if (field.name) {
          add(field.name, field)
          continue
        }
        const keys = field.type ? findComponent(field.type, library)?.valueKeys : undefined
        keys?.forEach(key => add(key))
        if (field.type != "table") {
          collect(contentOf(field, value, library) || [], check)
        } else if (visible) {
          tables.push(field)
        }
      }
    }
    collect(fields, () => true)

    let result = value
    const change = (name: string, entry: any) => {
      result = { ...result }
      if (entry === undefined) {
        delete result[name]
      } else {
        result[name] = entry
      }
      scopes[0].value = result
    }
    for (const [name, check] of hidden) {
      // Several fields can have the same name as long as only one of them is shown.
      // Of two fields that exclude each other only the first one is hidden
      if (shown.has(name) || check()) {
        continue
      }
      const fieldPath = joinPath(path, name)
      this.hidden(fieldPath)
      if (value?.[name] === undefined) {
        continue
      }
      const count = this.counts.get(fieldPath) || 0
      if (count == MAX_HIDDEN) {
        if (!this.endless.has(fieldPath)) {
          this.endless.add(fieldPath)
          console.error(`The rules hide and show the field "${fieldPath}" over and over again`)
        }
        continue
      }
      this.counts.set(fieldPath, count + 1)
      if (!this.kept.has(fieldPath)) {
        this.values.set(fieldPath, value[name])
      }
      change(name, undefined)
    }
    for (const [name, field] of shown) {
      const fieldPath = joinPath(path, name)
      if (this.values.has(fieldPath)) {
        if (result?.[name] === undefined) {
          change(name, this.values.get(fieldPath))
        }
        this.values.delete(fieldPath)
        this.kept.delete(fieldPath)
      }
      const entry = result?.[name]
      if (field && entry !== undefined) {
        const options = visibleOptions(field, scopes)
        const next = this.applyContent(field, options ? withoutHidden(field, options, entry) : entry, fieldPath, library, scopes)
        if (next !== entry) {
          change(name, next)
        }
      }
    }
    return tables.reduce((result, table) => this.applyContent(table, result, path, library, outer), result)
  }

  /** Goes through the fields within a field. */
  private applyContent(field: FieldDefinition, value: any, path: string, library: Library | undefined, scopes: RuleScope[]): any {
    if (typeof value != "object" || value === null || !hasRules(field)) {
      return value
    }
    if (field.type == "table" || Array.isArray(value)) {
      const rows = Array.isArray(value) ? value : value.data
      if (!Array.isArray(rows)) {
        return value
      }
      const rowsPath = rows === value ? path : joinPath(path, "data")
      const records = toRecords(rows, field as FormDefinition)
      const next = records.map((row, i) => typeof row == "object" && row !== null ? this.applyLevel((<FormDefinition>field).fields || [], row, `${rowsPath}[${i}]`, library, scopes) : row)
      if (next.every((row, i) => row === records[i])) {
        return value
      }
      const stored = fromRecords(next, field as FormDefinition)
      return rows === value ? stored : { ...value, data: stored }
    }
    const content = contentOf(field, value, library)
    return content ? this.applyLevel(content, value, path, library, scopes) : value
  }
}
