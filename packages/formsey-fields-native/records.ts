import { ButtonFieldDefinition, Column, FieldDefinition, getPath, Layout, resolveIcon, RowActions, TableLayout } from '@formsey/core';
import { html, TemplateResult } from "lit";

/** Texts that show a picture as an icon instead of the name of a registered icon. */
const PICTURE = /^(https?:|blob:|data:image\/|\.{0,2}\/)/i

const ROW_THEMES = ["muted", "success", "warning", "danger"]

export type SortDirection = "ascending" | "descending"
export type FieldColumn = { column: Column, field: FieldDefinition }

/** The layout of the columns. Without one every field gets a column. */
export function tableLayout(layout: Layout | undefined, fields: FieldDefinition[]): TableLayout {
  const table = layout?.formatter == "table" ? layout as TableLayout : undefined
  return { formatter: "table", ...table, columns: table?.columns || fields.flatMap(field => field.name ? [{ field: field.name, visible: true }] : []) }
}

/** The visible columns together with their field. */
export function visibleColumns(layout: TableLayout, fields: FieldDefinition[]): FieldColumn[] {
  return layout.columns.filter(column => column.visible).flatMap(column => {
    const field = fields.find(field => field.name == column.field)
    return field?.name ? [{ column, field }] : []
  })
}

/** Orders numbers by size, everything else alphabetically. */
function compare(a: any, b: any): number {
  return typeof a == "string" && typeof b == "string" ? a.localeCompare(b) : a > b ? 1 : a < b ? -1 : 0
}

/** The positions of the records after sorting. Empty values come last, groups stay together. */
export function sortOrder(records: any[], name: string, direction: SortDirection = "ascending", group?: string): number[] {
  const values = records.map(record => getPath(record, name))
  const empty = values.map(value => value === undefined || value === null || value === "")
  const groups = records.map(record => group ? getPath(record, group) : undefined)
  const groupOrder = new Map([...new Set(groups)].map((name, index) => [name, index]))
  const sign = direction == "descending" ? -1 : 1
  return records.map((record, index) => index).sort((a, b) =>
    groupOrder.get(groups[a])! - groupOrder.get(groups[b])! || Number(empty[a]) - Number(empty[b]) || (empty[a] ? 0 : compare(values[a], values[b]) * sign))
}

/** The direction after a click on the header. */
export function nextDirection(name: string, sortedBy: string | undefined, direction: SortDirection | undefined): SortDirection {
  return sortedBy == name && direction != "descending" ? "descending" : "ascending"
}

/** Whether one of the values contains the text the user is looking for. */
export function matches(record: any, paths: (string | undefined)[], query: string | undefined): boolean {
  return !query || paths.some(path => path && String(getPath(record, path) ?? "").toLowerCase().includes(query.toLowerCase()))
}

/** The icon of a record: the name of a registered one or the URL of a picture. */
export function recordIcon(icon: any): TemplateResult | undefined {
  return typeof icon == "string" && PICTURE.test(icon) ? html`<img src=${icon} alt="" loading="lazy" referrerpolicy="no-referrer">` : icon ? resolveIcon(icon) : undefined
}

/** The theme of a row, empty for the default one and everything unknown. */
export function themeOf(record: any, { rowTheme }: TableLayout): string {
  const name = rowTheme ? getPath(record, rowTheme) : undefined
  return ROW_THEMES.includes(name) ? name : ""
}

/** The heading above a record, undefined if it belongs to the group of the previous one. */
export function groupHeading(record: any, previous: any, group: string | undefined): any {
  const name = group ? getPath(record, group) : undefined
  return name && (!previous || getPath(previous, group!) !== name) ? name : undefined
}

/** The buttons of a row. The record may hide them or change their properties. */
export function rowButtons(actions: ButtonFieldDefinition[] | undefined, record: { rowActions?: RowActions } | undefined, disabled = false): ButtonFieldDefinition[] {
  return (actions || []).flatMap(action => {
    const changes = action.name ? record?.rowActions?.[action.name] : undefined
    if (changes === false) {
      return []
    }
    const button = { ...action, ...changes, type: "button", buttonType: "button", name: action.name } as ButtonFieldDefinition
    return [{ ...button, disabled: button.disabled || disabled } as ButtonFieldDefinition]
  })
}

/** Whether a button with this rule can be used while `count` records are selected, see `SelectionRule`. */
export function selectionFits(rule: boolean | string | undefined, count: number): boolean {
  if (typeof rule != "string") {
    return !rule || count > 0
  }
  const [, operator, first, last] = rule.match(/^\s*([<>%]?)\s*(\d+)\s*(?:-\s*(\d+)\s*)?$/) || []
  const number = Number(first)
  switch (first === undefined ? undefined : operator) {
    case ">":
      return count > number
    case "<":
      return count < number
    case "%":
      return number > 0 && count % number == 0
    case "":
      return last === undefined ? count == number : count >= number && count <= Number(last)
    default:
      // Not a rule: better than a button that does something with nothing
      return count > 0
  }
}
