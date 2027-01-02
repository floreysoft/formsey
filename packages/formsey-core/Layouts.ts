
/** Names of the supported breakpoints, from the smallest to the largest. */
export const SIZES = ["xs", "s", "m", "l", "xl"] as Size[]

export type Size = "xs" | "s" | "m" | "l" | "xl"

/** Maximum width in pixels for each size. */
export type Breakpoints = Partial<Record<Size, number>>

/** Sizes a responsive layout can be defined for, from the smallest to the largest. */
export const SUPPORTED_BREAKPOINTS: Size[] = SIZES

/** A field has a size as long as it is narrower than the breakpoint of that size (in pixels). */
export const DEFAULT_BREAKPOINTS: Breakpoints = {
  "xs": 320,
  "s": 568,
  "m": 768,
  "l": 1024,
  "xl": 1366
}
/**
 * A layout per size. A size without a layout uses the layout of the next
 * smaller size. Sizes refer to the width of the field, not of the viewport.
 */
export type ResponsiveLayout = {
  breakpoints?: Breakpoints
} & Partial<Record<Size, Layout>>

/** A layout is applied by the {@link Formatter} registered under the name `formatter`. */
export interface Layout {
  formatter: string
}

export interface SizeLayout extends Layout {
  formatter: "size"
  width?: string
}

/** Box properties shared by all container layouts. */
export interface BoxLayout extends Layout {
  margin?: "none" | "narrow" | "wide"
  padding?: "none" | "narrow" | "wide"
  elevation?: number
  border?: "sharp" | "soft"
  backgroundColor?: string
  fontSize?: "small" | "smaller" | "medium" | "larger" | "large"
}

/** Arranges the fields in a row or column using flexbox. */
export interface FlexLayout extends BoxLayout {
  formatter: "flex"
  direction: "horizontal" | "vertical"
  horizontal?: "left" | "center" | "right" | "expand"
  vertical?: "top" | "middle" | "bottom"
  gaps?: "none" | "narrow" | "wide"
  wrap?: "wrap" | "nowrap"
  grow?: {
    [index: string]: number
  }
}

/**
 * Arranges the fields in a grid of columns.
 * `columns` contains the relative width of each column, e.g. `[2, 1]`, or
 * objects of the form `{ width, horizontal }`. With `resizable` the user can drag
 * the space between two columns to change their width.
 */
export interface ColumnsLayout extends BoxLayout {
  formatter: "columns"
  gaps?: "none" | "narrow" | "wide"
  columns: any
  resizable?: boolean
}

/**
 * Arranges the fields in named grid areas. `areas` contains one string per
 * row with the names of the fields (`.` for an empty cell), as in CSS
 * `grid-template-areas`. Unnamed fields are addressed by type and index, see
 * `area()` in Registry.ts. `resizable` works like in a {@link ColumnsLayout}.
 */
export interface AreasLayout extends BoxLayout {
  formatter: "areas"
  columns: number[]
  areas: string[]
  resizable?: boolean
  gaps?: "none" | "narrow" | "wide"
  alignments?: {
    area: string,
    horizontal?: string,
    vertical?: string
  }[]
}

/**
 * A column of a `table`. `field` is the name of the field that is displayed.
 *
 * - `icon`: path of an icon in front of the text, the name of a registered icon or the URL of a picture
 * - `color`: path of a CSS color for the icon. Pictures get a ring in this color
 * - `badge`, `description`: names of fields or paths of texts next to and below the text
 * - `badgePosition`: with `description` the badge is below the text as well, in front of the description
 * - `wrap`: `wrap` breaks long texts, `lines` also keeps their line breaks. Without it the `wrap` of a `label` is used. Inputs
 *   stay as they are
 */
export type Column = {
  field: string
  visible?: boolean
  searchable?: boolean
  sortable?: boolean
  horizontal?: "left" | "center" | "right",
  width?: {
    selection: "auto" | "minmax"
    value?: {
      minWidth?: number
      minWidthUnit?: "em" | "px"
      maxWidth?: number
      maxWidthUnit?: "em" | "px"
    }
  }
  icon?: string
  color?: string
  badge?: string
  badgePosition?: "text" | "description"
  description?: string
  wrap?: "wrap" | "nowrap" | "lines"
}

/** The width of a column within `grid-template-columns`. */
export function columnWidth(column: Column, automatic = "auto"): string {
  if (column.width?.selection != "minmax") {
    return automatic
  }
  const { minWidth, minWidthUnit, maxWidth, maxWidthUnit } = column.width.value || {}
  return `minmax(${minWidth && minWidthUnit ? minWidth + minWidthUnit : "auto"},${maxWidth && maxWidthUnit ? maxWidth + maxWidthUnit : "auto"})`
}

/** The height of a row. */
export function rowHeight(layout: TableLayout): string {
  return { s: "2.5em", m: "3em", l: "4em", xl: "5em" }[layout.rowHeight || "s"] || "2.5em"
}

/**
 * Layout of a `table`. The first `fixedColumns` stay visible when it is scrolled horizontally, `fill: "shrink"` makes it
 * as narrow as possible. `rowTheme` is the path of the theme of a row within its record: `default`, `muted`, `success`,
 * `warning` or `danger`. Colors are not read by screen readers, so a text or an icon should say the same.
 */
export interface TableLayout extends BoxLayout {
  formatter: "table"
  vertical?: "top" | "middle" | "bottom"
  rowHeight?: "s" | "m" | "l" | "xl"
  fill?: "grow" | "shrink"
  fixedColumns?: number
  rowTheme?: string
  columns: Column[]
}