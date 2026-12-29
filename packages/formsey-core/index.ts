/**
 * Entry point of @formsey/core.
 *
 * Exports the public API and registers what every field library relies on:
 * the default icons and the formatters for the built-in layouts ("columns",
 * "table", "areas" and "flex").
 */
import '@floreysoft/icon';
import { FieldDefinition } from './FieldDefinitions';
import { drawIcon, OUTLINES } from './icons';
import { AreasLayout, BoxLayout, ColumnsLayout, FlexLayout } from './Layouts';
import { area, registerFormatter, registerIcon } from './Registry';

export * from './Closeable';
export { ColumnDividers } from './ColumnDividers';
export * from './Events';
export { showFailure } from './Failure';
export * from './Field';
export * from './FieldDefinitions';
export * from './Form';
export * from './FormField';
export { FormNavigator } from './FormNavigator';
export { cleanHtml, renderHelpText } from './HelpText';
export { drawIcon, drawOutline, isIconDrawing, OUTLINES } from './icons';
export type { IconDrawing } from './icons';
export * from './InvalidEvent';
export { LabeledField } from './LabeledField';
export { LayoutController } from './LayoutController';
export * from './Layouts';
export { MESSAGES } from './Messages';
export * from './Migration';
export { clone, containsPath, getPath, joinPath, relativePath, setPath, splitPath } from './Paths';
export { fromRecords, toRecords } from './PlainValues';
export * from './Registry';
export { RowAlignment } from './RowAlignment';
export { evaluateRule, hasRules, HiddenValues, isVisible, resolveRules, withScope } from './Rules';
export type { Rule, RuleScope, RuleValue } from './Rules';

registerIcon("Cut", drawIcon(OUTLINES.cut))
registerIcon("Copy", drawIcon(OUTLINES.copy))
registerIcon("Paste", drawIcon(OUTLINES.paste))

registerIcon("Minus", drawIcon(OUTLINES.minus))
registerIcon("Plus", drawIcon(OUTLINES.plus))

registerIcon("Sort ascending", drawIcon(OUTLINES.up))
registerIcon("Sort descending", drawIcon(OUTLINES.down))

registerIcon("Start", drawIcon(OUTLINES.start))
registerIcon("End", drawIcon(OUTLINES.end))
registerIcon("Previous", drawIcon(OUTLINES.previous))
registerIcon("Next", drawIcon(OUTLINES.next))

registerIcon("Back", drawIcon(OUTLINES.left))
registerIcon("Forward", drawIcon(OUTLINES.right))
registerIcon("Search", drawIcon(OUTLINES.search))
registerIcon("Checkmark", drawIcon(OUTLINES.check))
registerIcon("Delete", drawIcon(OUTLINES.trash))
registerIcon("Cancel", drawIcon(OUTLINES.close))

registerIcon("Full screen", drawIcon(OUTLINES.maximize))
registerIcon("Exit full screen", drawIcon(OUTLINES.minimize))

registerIcon("Dark mode", drawIcon(OUTLINES.moon))
registerIcon("Light mode", drawIcon(OUTLINES.sun))

/** Opacity of the overlay that tints elevated boxes (see `.fbg`). */
function elevationStyle(layout: BoxLayout): string {
  const opacity = layout.elevation == 1 ? "var(--formsey-elevation-1-opacity, 0)" : layout.elevation == 2 ? "var(--formsey-elevation-2-opacity, 0)" : layout.elevation == 3 ? "var(--formsey-elevation-3-opacity, 0)" : "var(--formsey-elevation-0-opacity, 0)"
  return `opacity:${opacity}`
}
function backgroundStyle(layout: BoxLayout): string {
  return layout.backgroundColor ? `--formsey-background:var(--formsey-bg-${layout.backgroundColor});background:var(--formsey-background, Canvas)` : ""
}
/** Margin, shadow and border radius of a box. */
function outerBoxStyle(layout: BoxLayout): string {
  const margin = layout.margin == "narrow" ? "var(--formsey-space-narrow, 8px)" : layout.margin == "wide" ? "var(--formsey-space-wide, 16px)" : "0"
  const shadow = layout.elevation == 1 ? "var(--formsey-elevation-1-shadow, none)" : layout.elevation == 2 ? "var(--formsey-elevation-2-shadow, none)" : layout.elevation == 3 ? "var(--formsey-elevation-3-shadow, none)" : "none"
  const borderRadius = layout.border == 'soft' ? "var(--formsey-border-radius, 4px)" : "0"
  return `margin:${margin};box-shadow:${shadow};border-radius:${borderRadius}`
}
/** Padding and font size of a box. */
function innerBoxStyle(layout: BoxLayout): string {
  const padding = layout.padding == "narrow" ? "var(--formsey-space-narrow, 8px)" : layout.padding == "wide" ? "var(--formsey-space-wide, 16px)" : "0"
  const fontSize = layout.fontSize ? `font-size:${layout.fontSize};` : ""
  return `${fontSize};padding:${padding};`
}
registerFormatter("columns", {
  innerBoxStyle,
  outerBoxStyle,
  elevationStyle,
  backgroundStyle,
  containerStyle(layout: ColumnsLayout): string {
    const gaps = layout.gaps == "wide" ? "var(--formsey-space-wide, 16px)" : layout.gaps == "none" ? "0" : "var(--formsey-space-narrow, 8px)"
    return `display:grid;grid-template-columns:${layout.columns?.map((column: any) => `minmax(0,${typeof column == "number" ? column : column.width}fr)`).join(" ") || "1fr"};gap:${gaps}`
  },
  fieldStyle(layout: ColumnsLayout, field: FieldDefinition, fields: FieldDefinition[], index: number): string {
    const horizontal = (<any>layout.columns?.[index % layout.columns.length])?.horizontal
    return `display:flex;flex-direction:column;align-items:${horizontal == "left" ? "flex-start" : horizontal == "right" ? "flex-end" : horizontal == "center" ? "center" : "stretch"}`
  }
})
registerFormatter("table", {
  innerBoxStyle,
  outerBoxStyle,
  elevationStyle,
  backgroundStyle,
})
registerFormatter("areas", {
  innerBoxStyle,
  outerBoxStyle,
  elevationStyle,
  backgroundStyle,
  containerStyle(layout: AreasLayout): string {
    const gaps = layout.gaps == "wide" ? "var(--formsey-space-wide, 16px)" : layout.gaps == "none" ? "0" : "var(--formsey-space-narrow, 8px)"
    return `display:grid;grid-template-columns:${layout.columns.map(column => `minmax(0,${column}fr)`).join(" ")};grid-template-areas:${layout.areas.map((row: string) => `'${row.split(" ").map(column => column == "." ? column : ("_" + column)).join(" ")}'`).join(" ")};gap:${gaps}`
  },
  fieldStyle(layout: AreasLayout, field: FieldDefinition, fields: FieldDefinition[]): string {
    const name = area(field, fields)
    const alignment = layout.alignments?.filter(alignment => alignment.area == name)?.[0]
    const horizontal = alignment?.horizontal
    const vertical = alignment?.vertical
    // Fields that have not been placed get a row of their own, otherwise they would cover each other
    const placed = layout.areas?.some(row => row.split(/\s+/).includes(name))
    return `${placed ? `grid-area:_${name}` : "grid-column:1/-1"};align-self:${vertical == "top" ? "start" : vertical == "bottom" ? "end" : vertical == "middle" ? "center" : "stretch"};justify-self:${horizontal == "left" ? "start" : horizontal == "right" ? "end" : horizontal == "center" ? "center" : "stretch"}`
  }
})
registerFormatter("flex", {
  innerBoxStyle,
  outerBoxStyle,
  elevationStyle,
  backgroundStyle,
  containerStyle(layout: FlexLayout): string {
    const gaps = layout.gaps == "wide" ? "var(--formsey-space-wide, 16px)" : layout.gaps == "none" ? "0" : "var(--formsey-space-narrow, 8px)"
    const horizontal = layout.horizontal == "left" ? "flex-start" : layout.horizontal == "right" ? "flex-end" : layout.horizontal == "expand" ? "space-between" : "center"
    const vertical = layout.vertical == "top" ? "flex-start" : layout.vertical == "bottom" ? "flex-end" : "center"
    const justifyContent = layout.direction == "vertical" ? vertical : horizontal
    const alignItems = layout.direction == "vertical" ? horizontal : vertical
    return `display:flex;flex-grow:1;flex-direction: ${layout.direction == "vertical" ? "column" : "row"};flex-wrap: ${layout.wrap == "wrap" ? "wrap" : "nowrap"};align-items:${alignItems};justify-content:${justifyContent};gap:${gaps}`
  },
  fieldStyle(layout: FlexLayout, field: FieldDefinition, fields: FieldDefinition[]): string {
    const name = area(field, fields)
    return `${layout.horizontal == "expand" && layout.direction == "vertical" ? "align-self:stretch;" : ""}flex-grow: ${layout.grow?.[name] || 0};`
  }
})