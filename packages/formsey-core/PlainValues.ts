import type { FieldDefinition } from './FieldDefinitions'
import { getPath, setPath } from './Paths'

/** A field with a list of entries that all have the same fields. */
interface ListDefinition {
  fields?: FieldDefinition[]
  plainValues?: boolean
}

/** The name of the only field, if just its values are stored: `["Ada"]` instead of `[{ "name": "Ada" }]`. */
function plainName({ fields, plainValues }: ListDefinition): string | undefined {
  return plainValues && fields?.length == 1 ? fields[0].name : undefined
}

/** The entries of a list as objects, also if only plain values are stored. */
export function toRecords(values: any[], definition: ListDefinition): any[] {
  const name = plainName(definition)
  if (!name) {
    return values
  }
  return values.map(value => {
    if (value === undefined || value === null) {
      return {}
    }
    // Has been stored before the definition got plain values
    if (typeof value == "object" && Object.keys(value).length == 1 && getPath(value, name) !== undefined) {
      return value
    }
    const record = {}
    setPath(record, name, value)
    return record
  })
}

/** The entries of a list as they are stored. Empty ones are `null`, so that they keep their place in JSON. */
export function fromRecords(records: any[], definition: ListDefinition): any[] {
  const name = plainName(definition)
  return name ? records.map(record => getPath(record, name) ?? null) : records
}
