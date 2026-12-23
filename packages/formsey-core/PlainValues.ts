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

/**
 * The entries of a list as objects, also if only plain values are stored. The
 * definition may have changed since then: Plain values that do not belong to it
 * anymore are those of the first field.
 */
export function toRecords(values: any[], definition: ListDefinition): any[] {
  const plain = plainName(definition)
  const isRecord = (value: any) => typeof value == "object" && value !== null && !Array.isArray(value)
  if (!plain && values.every(isRecord)) {
    return values
  }
  const name = plain || definition.fields?.[0]?.name
  return values.map(value => {
    if (value === undefined || value === null || !name) {
      return isRecord(value) ? value : {}
    }
    if (!plain && isRecord(value)) {
      return value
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
