import type { FieldDefinition } from './FieldDefinitions';
import type { ColumnsLayout, ResponsiveLayout } from './Layouts';
import { SIZES } from './Layouts';
import { findComponent, Library } from './Registry';

/** Version of the definition format. Stored as `version` in migrated definitions. */
export const DEFINITION_VERSION = 1

/** `minmax(0,1fr) minmax(0,2fr)` becomes `[1, 2]`. */
function parseColumns(template: string): number[] {
  const columns = [...template.matchAll(/([\d.]+)fr/g)].map(match => Number(match[1]))
  return columns.length > 0 ? columns : [1]
}

function parseSpace(value: string | undefined): "none" | "narrow" | "wide" {
  const size = Math.max(0, ...(value || "").split(/\s+/).map(token => parseFloat(token) || 0))
  return size == 0 ? "none" : size <= 10 ? "narrow" : "wide"
}

/**
 * Converts `layout.grids`, which held plain CSS per size, to the `columns`
 * layout. Grids with named areas are not covered and become columns as well.
 */
function migrateLayout(layout: any): ResponsiveLayout | undefined {
  if (!layout?.grids) {
    return layout
  }
  const { grids, ...migrated } = layout
  for (const size of SIZES) {
    const css = grids[size]
    if (css && !migrated[size]) {
      const properties: { [key: string]: string } = Object.fromEntries(css.split(";").filter((entry: string) => entry.includes(":")).map((entry: string) => {
        const [key, ...value] = entry.split(":")
        return [key.trim(), value.join(":").trim()]
      }))
      migrated[size] = {
        formatter: "columns",
        columns: parseColumns(properties["grid-template-columns"] || ""),
        gaps: parseSpace(properties["grid-gap"] || properties["gap"]),
        padding: parseSpace(properties["padding"])
      } as ColumnsLayout
    }
  }
  return migrated
}

/** Moves the fields and the layout of a nested `form` one level up. */
function unwrapForm(definition: any): any {
  if (!definition.form || definition.fields) {
    return definition
  }
  const { form, ...rest } = definition
  return { ...rest, fields: form.fields || [], ...(form.layout && !rest.layout ? { layout: form.layout } : {}) }
}

function migrateField(definition: any, from: number, library?: Library): any {
  let migrated = { ...definition }
  if (from < 1) {
    migrated = unwrapForm(migrated)
    if (migrated.layout && typeof migrated.layout === "object") {
      migrated.layout = migrateLayout(migrated.layout)
    }
  }
  if (Array.isArray(migrated.fields)) {
    migrated.fields = migrated.fields.map((field: any) => migrateField(field, from, library))
  }
  for (const key of ["selections", "pages"]) {
    if (Array.isArray(migrated[key])) {
      migrated[key] = migrated[key].map((selection: any) => migrateField(selection, from, library))
    }
  }
  for (const key of ["first", "second"]) {
    if (migrated[key] && typeof migrated[key] === "object") {
      migrated[key] = migrateField(migrated[key], from, library)
    }
  }
  const component = migrated.type ? findComponent(migrated.type, library) : undefined
  return component?.migrateDefinition ? component.migrateDefinition(from, migrated) : migrated
}

/**
 * Upgrades a definition saved by an older version of Formsey and returns a
 * copy, the original is not changed. Definitions without a `version` are
 * treated as the format used before 0.5.
 *
 * Components may contribute with `migrateDefinition`.
 */
export function migrateDefinition<T extends FieldDefinition>(definition: T, library?: Library): T & { version: number } {
  const from = Number((<any>definition).version) || 0
  if (from >= DEFINITION_VERSION) {
    return definition as T & { version: number }
  }
  return { ...migrateField(definition, from, library), version: DEFINITION_VERSION }
}
