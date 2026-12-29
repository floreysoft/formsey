import type { FormDefinition } from '@formsey/core';
import { MORE_EXAMPLES } from './more-examples';
import './sources';

/** One entry in the playground's example switcher. */
export interface Example {
  title: string
  definition: FormDefinition
  value?: { [key: string]: any }
}

/**
 * Field definitions are plain JSON. Each field type adds its own properties
 * (see FieldDefinitions.ts), which the generic `FieldDefinition[]` type of
 * `fields` cannot express, hence the loosely typed helper.
 */
function define(definition: { [key: string]: any }): FormDefinition {
  return definition as FormDefinition
}

const OPTIONS = [
  { label: "Red", value: "red" },
  { label: "Green", value: "green" },
  { label: "Blue", value: "blue" }
]

/**
 * A responsive layout: one column on phones, two from the "m" breakpoint up.
 * Breakpoints are measured against the width of the form, not the viewport.
 */
const TWO_COLUMNS = {
  xs: { formatter: "columns", columns: [1], gaps: "narrow", padding: "wide" },
  m: { formatter: "columns", columns: [1, 1], gaps: "wide", padding: "wide" }
}

const ONE_COLUMN = {
  xs: { formatter: "columns", columns: [1], gaps: "narrow", padding: "wide" }
}

/** An entry of the log. Its level is the color of the row. */
export function logEntry(i: number) {
  const id = String(i), time = `8:${String(i % 60).padStart(2, "0")}`
  switch (i % 8) {
    case 0:
      return { id, time, icon: "Play", color: "#2563eb", level: "muted", text: "Backup started" }
    case 3:
      return { id, time, icon: "Light mode", level: "warning", text: "Warning: the disk is almost full" }
    case 6:
      return { id, time, icon: "Cancel", level: "danger", text: "Error: 2 files could not be read\n  report.pdf\n  notes.txt" }
    case 7:
      return { id, time, icon: "Checkmark", level: "success", text: "Backup finished" }
    default:
      return { id, time, icon: "Copy", text: `Folder ${i} copied` }
  }
}

/** A drawing instead of the photo of a person. */
function portrait(color: string): string {
  return "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="${color}" d="M0 0h24v24H0z"/><circle cx="12" cy="9" r="4.5"/><path d="M3 24a9 8 0 0 1 18 0"/></svg>`)
}

export const EXAMPLES: Example[] = [
  {
    title: "Contact form",
    definition: define({
      type: "form",
      layout: TWO_COLUMNS,
      fields: [
        { type: "string", name: "firstName", label: "First name", required: true, autocomplete: "given-name" },
        { type: "string", name: "lastName", label: "Last name", required: true, autocomplete: "family-name" },
        { type: "email", name: "email", label: "Email", helpText: "We will never share your address", required: true },
        { type: "phone", name: "phone", label: "Phone" },
        { type: "text", name: "message", label: "Message", placeholder: "How can we help?" },
        { type: "checkbox", name: "newsletter", label: "Newsletter", controlLabel: "Keep me posted" },
        { type: "button", name: "send", text: "Send", buttonType: "submit", theme: "primary" },
        { type: "button", name: "reset", text: "Start over", buttonType: "reset", confirm: true },
        { type: "link", name: "privacy", text: "How do we use your data?" }
      ]
    }),
    value: { firstName: "Ada" }
  },
  {
    title: "Inputs",
    definition: define({
      type: "form",
      layout: TWO_COLUMNS,
      fields: [
        { type: "string", name: "string", label: "String", placeholder: "Single line" },
        { type: "password", name: "password", label: "Password" },
        { type: "number", name: "number", label: "Number", min: 0, max: 10, step: 1 },
        { type: "range", name: "range", label: "Range", min: 0, max: 100 },
        { type: "url", name: "url", label: "URL" },
        { type: "search", name: "search", label: "Search" },
        { type: "date", name: "date", label: "Date" },
        { type: "time", name: "time", label: "Time" },
        { type: "datetime", name: "datetime", label: "Date and time" },
        { type: "duration", name: "duration", label: "Duration" },
        { type: "timer", name: "timer", label: "Timer", editable: true },
        { type: "month", name: "month", label: "Month" },
        { type: "week", name: "week", label: "Week" },
        { type: "color", name: "color", label: "Color" },
        { type: "icon", name: "icon", label: "Icon" },
        { type: "text", name: "text", label: "Text" },
        { type: "upload", name: "upload", label: "Upload", multiple: true }
      ]
    }),
    value: { number: 3, color: "#d97706" }
  },
  {
    title: "Choices",
    definition: define({
      type: "form",
      layout: TWO_COLUMNS,
      fields: [
        { type: "checkbox", name: "checkbox", label: "Checkbox", controlLabel: "I agree" },
        { type: "switch", name: "switch", label: "Switch", controlLabel: "Enabled" },
        { type: "checkboxes", name: "checkboxes", label: "Checkboxes", options: OPTIONS, layout: "vertical", other: true },
        { type: "multipleChoice", name: "multipleChoice", label: "Multiple choice", options: OPTIONS, layout: "vertical" },
        { type: "select", name: "select", label: "Select", options: OPTIONS },
        { type: "list", name: "list", label: "List", options: OPTIONS },
        { type: "combobox", name: "combobox", label: "Combobox", options: OPTIONS },
        {
          type: "toggle", name: "toggle", label: "Toggle", buttons: [
            { name: "left", text: "Left" },
            { name: "center", text: "Center" },
            { name: "right", text: "Right" }
          ]
        },
        { type: "scale", name: "scale", label: "Scale", minLabel: "Bad", maxLabel: "Good" },
        { type: "grid", name: "grid", label: "Grid", rows: [{ label: "Monday", value: "mon" }, { label: "Tuesday", value: "tue" }], columns: OPTIONS }
      ]
    }),
    value: { select: "green", toggle: "center" }
  },
  {
    title: "Sections",
    definition: define({
      type: "form",
      layout: ONE_COLUMN,
      fields: [
        { type: "title", label: "Nested sections", helpText: "Forms can be nested, repeated and switched on demand" },
        {
          type: "optionalSection", name: "shipping", label: "Shipping", control: "switch", controlLabel: "Ship to a different address",
          layout: TWO_COLUMNS,
          fields: [
            { type: "string", name: "street", label: "Street" },
            { type: "string", name: "city", label: "City" }
          ]
        },
        {
          type: "repeatingSection", name: "guests", label: "Guests", min: 1, max: 4,
          layout: TWO_COLUMNS,
          fields: [
            { type: "string", name: "name", label: "Name", required: true },
            { type: "email", name: "email", label: "Email" }
          ]
        },
        {
          type: "selectableSection", name: "payment", label: "Payment", control: "select", key: "method",
          selections: [
            { label: "Invoice", value: "invoice", fields: [{ type: "string", name: "vatId", label: "VAT ID" }] },
            { label: "Card", value: "card", fields: [{ type: "string", name: "holder", label: "Card holder" }] }
          ]
        },
        {
          type: "dialogSection", name: "details", header: "Details", width: "24em",
          trigger: { type: "button", text: "Open dialog" },
          actions: [
            { type: "button", name: "ok", text: "OK", theme: "primary" },
            { type: "button", name: "cancel", text: "Cancel" }
          ],
          layout: ONE_COLUMN,
          fields: [
            { type: "string", name: "note", label: "Note" }
          ]
        },
        {
          type: "tabs", name: "tabs", location: "top", expand: false,
          selections: [
            { label: "First", value: "first", name: "first", layout: ONE_COLUMN, fields: [{ type: "string", name: "a", label: "Field on the first tab" }] },
            { label: "Second", value: "second", name: "second", layout: ONE_COLUMN, fields: [{ type: "string", name: "b", label: "Field on the second tab" }] }
          ]
        },
        {
          type: "pages", name: "pages",
          pages: [
            { label: "Your name", value: "name", layout: ONE_COLUMN, fields: [{ type: "string", name: "name", label: "Name", required: true }] },
            { label: "Your address", value: "address", helpText: "Only used for the delivery", layout: ONE_COLUMN, fields: [{ type: "address", name: "address", label: "Address" }] },
            { label: "Anything else?", value: "more", layout: ONE_COLUMN, fields: [{ type: "text", name: "note", label: "Note" }] }
          ]
        }
      ]
    })
  },
  {
    title: "Tables and popups",
    definition: define({
      type: "form",
      layout: ONE_COLUMN,
      fields: [
        {
          type: "table", name: "invoice", label: "Table", pageLength: 5, addRows: true, required: true, selectable: true,
          layout: {
            xs: {
              formatter: "table", columns: [
                { field: "item", visible: true, sortable: true, searchable: true },
                { field: "amount", visible: true, sortable: true, horizontal: "right" },
                { field: "price", visible: true, sortable: true, horizontal: "right" }
              ]
            }
          },
          fields: [
            { type: "string", name: "item", label: "Item", required: true },
            { type: "number", name: "amount", label: "Amount", min: 1, default: 1 },
            { type: "number", name: "price", label: "Price", min: 0, step: 0.01 }
          ]
        },
        {
          type: "popupSection", name: "filter", trigger: { type: "button", text: "Open popup" },
          layout: ONE_COLUMN,
          fields: [
            { type: "string", name: "query", label: "Search for" },
            { type: "switch", name: "archived", controlLabel: "Include archived" }
          ]
        },
        {
          type: "list", name: "city", label: "List with search", searchThreshold: 3, options: ["Berlin", "Hamburg", "Cologne", "Munich", "Leipzig"].map(label => ({ label, value: label.toLowerCase() }))
        },
        { type: "timezone", name: "timezone", label: "Time zone" },
        { type: "currency", name: "currency", label: "Currency" }
      ]
    }),
    value: { invoice: { data: [["Coffee", 2, 3.5], ["Tea", 1, 2.8], ["Cake", 3, 4.2], ["Water", 2, 2.1], ["Juice", 1, 3.9], ["Soup", 1, 6.5]].map(([item, amount, price]) => ({ item, amount, price })) }, city: "hamburg" }
  },
  {
    title: "Lists",
    definition: define({
      type: "form",
      layout: ONE_COLUMN,
      fields: [
        {
          type: "table", mode: "readonly", name: "file", label: "Files from a server", source: "files", search: true, selectable: true, preselect: true, height: "260px", required: true,
          fields: [
            { type: "label", name: "name", label: "Name" },
            { type: "label", name: "owner", label: "Owner" },
            { type: "numberFormat", name: "size", label: "Size" },
            { type: "dateFormat", name: "changed", label: "Changed", dateStyle: "medium" }
          ],
          // On a phone the owner is shown below the name
          layout: {
            xs: { formatter: "table", columns: [{ field: "name", visible: true, sortable: true, icon: "icon", description: "owner" }, { field: "changed", visible: true, sortable: true }] },
            m: { formatter: "table", columns: [{ field: "name", visible: true, sortable: true, icon: "icon" }, { field: "owner", visible: true, sortable: true }, { field: "size", visible: true, sortable: true, horizontal: "right" }, { field: "changed", visible: true, sortable: true }] }
          }
        },
        {
          type: "tree", name: "folder", label: "Folders", source: "folders", height: "260px", preselect: true, pageLength: 40, items: [
            { id: "drive", label: "My Drive", icon: "Play", hasChildren: true, open: true },
            { id: "shared", label: "Shared drives", icon: "Play", selectable: false, children: [{ id: "sales", label: "Sales", icon: "Copy", color: "#16a34a", hasChildren: true }, { id: "archive", label: "Archive", icon: "Copy", color: "#dc2626", badge: "250", hasChildren: true }] },
            { id: "broken", label: "Not available", icon: "Play", hasChildren: true },
            { id: "trash", label: "Trash", icon: "Cancel" }
          ]
        },
        {
          type: "table", mode: "readonly", name: "timers", label: "Buttons in each row", group: "state",
          fields: [{ type: "label", name: "title" }],
          layout: { xs: { formatter: "table", columns: [{ field: "title", visible: true, icon: "icon", badge: "plan", description: "text" }] } },
          rowActions: [{ type: "button", name: "run", text: "Run now" }, { type: "button", name: "remove", icon: "Cancel", tooltip: "Remove", confirm: true }],
          items: [
            { id: "1", icon: "Light mode", title: "Send the invoices", plan: "daily", text: "Next run tomorrow at 8 o'clock", state: "Active" },
            { id: "2", icon: "Light mode", title: "Monthly report", plan: "monthly", text: "Next run on the first day of the month", state: "Active", rowActions: { remove: false } },
            { id: "3", icon: "Dark mode", title: "Clean up", plan: "weekly", text: "Stopped after an error", state: "Paused", rowActions: { run: { text: "Resume" } } }
          ]
        },
        { type: "table", mode: "readonly", name: "several", label: "Several records", source: "files", selectable: true, multiselect: true, search: true, height: "180px", fields: [{ type: "label", name: "name" }], layout: { xs: { formatter: "table", columns: [{ field: "name", visible: true, description: "owner" }] } } },
        { type: "table", mode: "readonly", name: "offline", label: "The server cannot be reached", source: "offline" }
      ]
    })
  },
  {
    title: "Log and colors",
    definition: define({
      type: "form",
      layout: ONE_COLUMN,
      fields: [
        {
          // The button adds an entry, see main.ts. The last one stays visible, unless you scroll up
          type: "table", mode: "readonly", name: "log", label: "Log", height: "220px", followEnd: true, selectable: true, selectOnFocus: false,
          fields: [{ type: "label", name: "text", wrap: "lines" }],
          layout: { xs: { formatter: "table", rowTheme: "level", columns: [{ field: "text", visible: true, icon: "icon", color: "color", description: "time" }] } },
          items: Array.from({ length: 24 }, (_, i) => logEntry(i))
        },
        { type: "button", name: "addEntry", text: "Add an entry" },
        {
          type: "table", mode: "readonly", name: "people", label: "People", fields: [{ type: "label", name: "name" }],
          layout: { xs: { formatter: "table", columns: [{ field: "name", visible: true, icon: "photo", color: "color", description: "text" }] } },
          items: [
            { id: "ada", name: "Ada Lovelace", photo: portrait("#93c5fd"), color: "#2563eb", text: "Writes a note" },
            { id: "grace", name: "Grace Hopper", photo: portrait("#fcd34d"), color: "#db2777", text: "Is reading" }
          ]
        },
        { type: "label", name: "address", label: "A text with line breaks", wrap: "lines" },
        { type: "progress", name: "used", label: "Default", max: 100 },
        { type: "progress", name: "free", label: "Success", max: 100, theme: "success" },
        { type: "progress", name: "low", label: "Warning", max: 100, theme: "warning" },
        { type: "progress", name: "empty", label: "Danger", max: 100, theme: "danger" },
        { type: "label", default: "Everything has been saved", theme: "success" }
      ]
    }),
    value: { address: "Ada Lovelace\nMain Street 1\n12345 London", used: 60, free: 75, low: 20, empty: 5 }
  },
  {
    title: "Menus and dragging",
    definition: define({
      type: "form",
      layout: { ...ONE_COLUMN, m: { formatter: "areas", columns: [1, 1], areas: ["bar bar", "parts steps"], gaps: "wide", padding: "wide", alignments: [{ area: "parts", vertical: "top" }] } },
      fields: [
        {
          type: "form", name: "bar", layout: { xs: { formatter: "flex", horizontal: "left", wrap: "wrap", gaps: "narrow" } },
          fields: [
            {
              type: "button", name: "edit", text: "Edit", buttonType: "menu", items: [
                { name: "undo", text: "Undo", shortcut: "Ctrl+Z", icon: "Back" },
                { name: "redo", text: "Redo", shortcut: "Ctrl+Y", icon: "Forward", disabled: true, tooltip: "There is nothing to redo" },
                { separator: true },
                { name: "copy", text: "Copy", shortcut: "Ctrl+C", icon: "Copy" },
                { name: "paste", text: "Paste", shortcut: "Ctrl+V", icon: "Paste" }
              ]
            },
            {
              type: "button", name: "view", text: "View", buttonType: "menu", items: [
                { name: "grid", text: "Grid", checked: true, group: "Show" },
                { name: "ruler", text: "Ruler", checked: false, group: "Show" },
                { name: "open", text: "Open all", group: "Steps" },
                { name: "close", text: "Close all", group: "Steps" }
              ]
            },
            { type: "button", name: "more", icon: "Plus", tooltip: "Add a step", buttonType: "menu", items: [{ name: "text", text: "Text" }, { name: "picture", text: "Picture" }] }
          ]
        },
        {
          // Drag them into the steps, or add them with a click or Enter, see main.ts
          type: "tree", name: "parts", label: "Parts", draggable: true, selectOnFocus: false, items: [
            { id: "content", label: "Content", open: true, selectable: false, children: ["Text", "Picture", "Table"].map(label => ({ id: label, label, icon: "Copy", color: "#16a34a", itemActions: [{ name: "help", icon: "Search", tooltip: "Help" }] })) },
            { id: "control", label: "Control", open: true, selectable: false, children: ["Wait", "Repeat"].map(label => ({ id: label, label, icon: "Play" })) }
          ]
        },
        // A field of this application, see StepsField.ts
        { type: "steps", name: "steps", label: "Steps" }
      ]
    }),
    value: { steps: ["Start", "Read a file", "Send a message", "Wait for an answer", "Write a report", "Clean up"].map((label, i) => ({ id: String(i), label })) }
  },
  {
    title: "Pickers",
    definition: define({
      type: "form",
      layout: ONE_COLUMN,
      fields: [
        {
          type: "picker", name: "file", label: "File in a folder", source: "files", search: true, required: true, title: "Select a file",
          folders: {
            source: "folders", items: [
              { id: "drive", label: "My Drive", icon: "Play", hasChildren: true, open: true },
              { id: "shared", label: "Shared drives", icon: "Play", selectable: false, children: [{ id: "sales", label: "Sales", icon: "Copy", color: "#16a34a", hasChildren: true }, { id: "archive", label: "Archive", icon: "Copy", color: "#dc2626", hasChildren: true }] }
            ]
          },
          actions: [{ name: "create", text: "Create" }, { name: "configure", text: "Configure", selection: true }],
          fields: [{ type: "label", name: "name", label: "Name" }, { type: "dateFormat", name: "changed", label: "Changed", dateStyle: "medium" }],
          layout: { xs: { formatter: "table", columns: [{ field: "name", visible: true, sortable: true, icon: "icon" }, { field: "changed", visible: true, sortable: true }] } }
        },
        {
          type: "picker", name: "files", label: "Several files that have been picked before", source: "files", multiselect: true, search: true, default: ["file-3", "file-8", "deleted-file"],
          fields: [{ type: "label", name: "name", label: "Name" }, { type: "dateFormat", name: "changed", label: "Changed", dateStyle: "medium" }],
          layout: { xs: { formatter: "table", columns: [{ field: "name", visible: true, sortable: true, icon: "icon" }, { field: "changed", visible: true, sortable: true }] } }
        },
        { type: "picker", name: "color", label: "Without a server", placeholder: "Choose a color", items: [{ id: "red", label: "Red" }, { id: "green", label: "Green" }, { id: "blue", label: "Blue" }] },
        { type: "picker", name: "fixed", label: "Read-only", source: "files", readonly: true, default: "file-1", fields: [{ type: "label", name: "name" }] }
      ]
    })
  },
  {
    title: "Extended",
    definition: define({
      type: "form",
      layout: ONE_COLUMN,
      fields: [
        { type: "markdown", default: "## Markdown\nRendered with **marked**, cleaned by DOMPurify and highlighted by highlight.js:\n```javascript\nconst answer = 42\n```" },
        { type: "sourceCode", name: "source", label: "Source code", mode: "javascript", gutter: true, height: 140 },
        { type: "templateText", name: "greeting", label: "Text with variables", placeholder: "Type \"cust\"", completions: ["customer.name", "customer.email", "orders[].total"] },
        { type: "signature", name: "signature", label: "Signature", width: "100%", height: "140px" },
        { type: "name", name: "name", label: "Name (compound field)" },
        {
          type: "address", name: "address", label: "Address (compound field)",
          includeAddressLine1: true, labelAddressLine1: "Street",
          includePostalCode: true, labelPostalCode: "Postal code",
          includeCity: true, labelCity: "City"
        }
      ]
    }),
    value: { source: "function hello() {\n  return 'Formsey'\n}" }
  },
  ...MORE_EXAMPLES
]
