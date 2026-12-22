/**
 * Paths address a value within nested data, e.g. `"address.city"` or
 * `"guests[0].name"`. Events, errors and `focusField()` use the same paths.
 */

/** Splits a path into its segments: `"a.b[0].c"` becomes `["a", "b", "0", "c"]`. */
export function splitPath(path: string): string[] {
  return path.split(/[.[\]]/).filter(segment => segment !== "")
}

/** Reads a value from nested data. Returns undefined if any part of the path is missing. */
export function getPath(data: any, path: string): any {
  if (data === undefined || data === null || !path) {
    return undefined
  }
  return splitPath(path).reduce((found, segment) => found === undefined || found === null ? undefined : found[segment], data)
}

/** Writes a value into nested data. Missing objects and arrays on the way are created. */
export function setPath(data: any, path: string, value: any): void {
  if (!data || !path) {
    return
  }
  const segments = splitPath(path)
  if (segments.some(segment => segment === "__proto__" || segment === "constructor" || segment === "prototype")) {
    return
  }
  const last = segments.pop()!
  segments.forEach((segment, i) => {
    if (typeof data[segment] !== "object" || data[segment] === null) {
      data[segment] = /^\d+$/.test(segments[i + 1] ?? last) ? [] : {}
    }
    data = data[segment]
  })
  data[last] = value
}

/** Appends a name to a path. Without a name the path stays the same. */
export function joinPath(path: string | undefined, name: string | undefined): string {
  return name ? (path ? `${path}.${name}` : name) : path || ""
}

/** True if `path` is `parent` itself or lies within it. Compares whole segments. */
export function containsPath(parent: string, path: string): boolean {
  return parent === "" || path === parent || path.startsWith(parent + ".") || path.startsWith(parent + "[")
}

/** The part of `path` below `parent`, e.g. `relativePath("a", "a.b[0]")` is `"b[0]"`. */
export function relativePath(parent: string, path: string): string {
  return parent === "" ? path : path.substring(parent.length).replace(/^\./, "")
}

/** Copies plain data, e.g. a value or a default. Data that cannot be copied, like templates, is returned as is. */
export function clone<T>(data: T): T {
  try {
    return structuredClone(data)
  } catch {
    return data
  }
}
