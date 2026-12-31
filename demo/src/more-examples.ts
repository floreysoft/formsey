import type { FormDefinition } from '@formsey/core';
import type { Example } from './examples';

/** Everything the first examples leave out: layouts, rules, states and the less common field types and options. */

/** Field definitions are plain JSON, see `define` in examples.ts. */
function define(definition: { [key: string]: any }): FormDefinition {
  return definition as FormDefinition
}

const ONE_COLUMN = {
  xs: { formatter: "columns", columns: [1], gaps: "narrow", padding: "wide" }
}

const TWO_COLUMNS = {
  xs: { formatter: "columns", columns: [1], gaps: "narrow", padding: "wide" },
  m: { formatter: "columns", columns: [1, 1], gaps: "wide", padding: "wide" }
}

/** Nested forms do not need a padding of their own. */
const INNER = {
  xs: { formatter: "columns", columns: [1], gaps: "narrow" }
}

const ROW = {
  xs: { formatter: "flex", direction: "horizontal", horizontal: "left", wrap: "wrap", gaps: "narrow" }
}

/** Some text fields, for examples that are about their arrangement. */
function strings(...labels: string[]) {
  return labels.map(label => ({ type: "string", name: label.toLowerCase().replace(/ /g, "_"), label }))
}

/** Drawings instead of photos, so that the demo works offline. */
function landscape(sky: string, ground: string): string {
  return "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 100" width="320" height="200"><path fill="${sky}" d="M0 0h160v100H0z"/><circle cx="120" cy="28" r="12" fill="#fff" opacity=".8"/><path fill="${ground}" d="M0 80 45 35l30 30 20-18 65 40v13H0z"/></svg>`)
}

const CITIES = [
  { label: "Berlin", value: "berlin", group: "Germany", description: "The capital" },
  { label: "Hamburg", value: "hamburg", group: "Germany", description: "With the largest port" },
  { label: "Paris", value: "paris", group: "France", description: "The capital" },
  { label: "Lyon", value: "lyon", group: "France", description: "Between Rhone and Saone" }
]

const DAYS = [{ label: "Monday", value: "mon" }, { label: "Tuesday", value: "tue" }, { label: "Wednesday", value: "wed" }]

const SHIFTS = [{ label: "Morning", value: "am" }, { label: "Afternoon", value: "pm" }, { label: "Night", value: "night" }]

export const MORE_EXAMPLES: Example[] = [
  {
    title: "Layouts",
    definition: define({
      type: "form",
      layout: { xs: { formatter: "columns", columns: [1], gaps: "wide", padding: "wide" } },
      fields: [
        {
          // Drag the line between the columns, or move it with the arrow keys
          type: "form", name: "resizable", label: "Resizable columns", helpText: "Drag the line between the columns",
          layout: { xs: { formatter: "columns", columns: [1, 1, 1], gaps: "wide", resizable: true } },
          fields: strings("First name", "Last name", "Company", "Street", "City", "Country")
        },
        {
          type: "form", name: "areas", label: "Resizable areas",
          layout: { xs: { formatter: "areas", columns: [1, 2], areas: ["title title", "side text", "note text"], gaps: "wide", resizable: true } },
          fields: [{ type: "string", name: "title", label: "Title" }, { type: "string", name: "side", label: "Side" }, { type: "string", name: "note", label: "Note" }, { type: "text", name: "text", label: "Text over two rows" }]
        },
        {
          type: "form", name: "sizes", label: "Columns for each size", helpText: "One, two or four columns, depending on the width of the form",
          layout: {
            xs: { formatter: "columns", columns: [1], gaps: "narrow" },
            s: { formatter: "columns", columns: [1, 1], gaps: "narrow" },
            l: { formatter: "columns", columns: [1, 1, 1, 1], gaps: "narrow" }
          },
          fields: strings("One", "Two", "Three", "Four")
        },
        {
          type: "form", name: "flex", label: "In a row, the first field takes the room that is left",
          layout: { xs: { formatter: "flex", direction: "horizontal", horizontal: "left", vertical: "bottom", gaps: "narrow", grow: { query: 1 } } },
          fields: [{ type: "search", name: "query", label: "Search for" }, { type: "button", name: "search", text: "Search", theme: "primary" }, { type: "button", name: "clear", text: "Clear" }]
        },
        {
          type: "form", name: "aligned", label: "Aligned by their inputs", helpText: "No matter which field has a label or a help text",
          layout: { xs: { formatter: "columns", columns: [1, 1, 1], gaps: "wide" } },
          fields: [{ type: "string", name: "a", label: "With a help text", helpText: "This text is only below the first field" }, { type: "string", name: "b", ariaLabel: "Without a label", placeholder: "Without a label" }, { type: "duration", name: "c", label: "Duration" }]
        },
        {
          type: "form", name: "box", label: "Box with a shadow",
          layout: { xs: { formatter: "columns", columns: [1, 1], gaps: "wide", padding: "wide", margin: "narrow", elevation: 3, border: "soft", backgroundColor: "var(--formsey-bg-2)" } },
          fields: strings("Left", "Right")
        }
      ]
    })
  },
  {
    title: "Panels",
    definition: define({
      type: "form",
      layout: { xs: { formatter: "columns", columns: [1], gaps: "wide", padding: "wide" } },
      fields: [
        { type: "panel", name: "contact", label: "Panel", icon: "Copy", layout: TWO_COLUMNS, fields: [{ type: "string", name: "name", label: "Name" }, { type: "email", name: "email", label: "Email" }] },
        {
          // Tabs, if there is not enough room for both
          type: "responsivePanel", name: "responsive",
          first: { label: "Side by side", value: "first", icon: "Light mode", layout: ONE_COLUMN, fields: strings("Left") },
          second: { label: "or as tabs", value: "second", icon: "Dark mode", layout: ONE_COLUMN, fields: strings("Right") }
        },
        {
          type: "horizontalSplitPanel", name: "horizontal",
          first: { layout: ONE_COLUMN, fields: strings("Left of the divider") },
          second: { layout: ONE_COLUMN, fields: strings("Right of the divider") }
        },
        {
          type: "verticalSplitPanel", name: "vertical",
          first: { layout: ONE_COLUMN, fields: strings("Above the divider") },
          second: { layout: ONE_COLUMN, fields: strings("Below the divider") }
        }
      ]
    })
  },
  {
    title: "Rules and states",
    definition: define({
      type: "form",
      layout: TWO_COLUMNS,
      fields: [
        { type: "select", name: "contact", label: "How can we reach you?", options: [{ label: "By email", value: "email" }, { label: "By phone", value: "phone" }, { label: "Not at all", value: "none" }] },
        { type: "email", name: "email", label: "Email", helpText: "Only visible and required if you have chosen it", required: true, visible: { field: "contact", is: "email" } },
        { type: "phone", name: "phone", label: "Phone", required: true, visible: { field: "contact", is: "phone" } },
        { type: "number", name: "guests", label: "Guests", min: 1, max: 20 },
        { type: "text", name: "reason", label: "Reason", helpText: "Required for more than 5 guests", required: { field: "guests", above: 5 } },
        { type: "checkbox", name: "locked", label: "Delivery", controlLabel: "Use the usual address" },
        { type: "string", name: "address", label: "Address", disabled: { field: "locked", is: true } },
        { type: "string", name: "code", label: "Pattern", placeholder: "ABC-123", pattern: "[A-Z]{3}-[0-9]{3}", customValidity: "Three letters, a hyphen and three digits" },
        { type: "string", name: "short", label: "Length", helpText: "3 to 8 characters", minlength: 3, maxlength: 8 },
        { type: "string", name: "site", label: "Prefix and suffix", prefix: "https://", suffix: ".example.com" },
        { type: "number", name: "price", label: "Number with a suffix", suffix: "EUR", min: 0, step: 0.01 },
        { type: "date", name: "day", label: "Limited date", min: "2026-01-01", max: "2026-12-31", helpText: "Within 2026" },
        { type: "string", name: "readonly", label: "Read-only", readonly: true },
        { type: "select", name: "readonlySelect", label: "Read-only", readonly: true, options: DAYS },
        { type: "string", name: "disabled", label: "Disabled", disabled: true },
        { type: "select", name: "disabledSelect", label: "Disabled", disabled: true, options: DAYS },
        // Not visible, but part of the value
        { type: "hidden", name: "origin", default: "playground" }
      ]
    }),
    value: { contact: "email", guests: 2, locked: true, address: "Main Street 1", readonly: "Cannot be changed", readonlySelect: "mon", disabled: "Cannot be used", disabledSelect: "tue" }
  },
  {
    title: "Buttons",
    definition: define({
      type: "form",
      layout: { xs: { formatter: "columns", columns: [1], gaps: "wide", padding: "wide" } },
      fields: [
        {
          type: "form", label: "Themes", layout: ROW,
          fields: ["default", "primary", "success", "warning", "danger"].map(theme => ({ type: "button", name: theme, text: theme[0].toUpperCase() + theme.slice(1), theme }))
        },
        {
          type: "form", label: "Icons", layout: ROW,
          fields: [
            { type: "button", name: "before", text: "Before the text", icon: "Copy" },
            { type: "button", name: "after", text: "After the text", icon: "Forward", iconPosition: "end" },
            { type: "button", name: "only", icon: "Search", tooltip: "Only an icon" }
          ]
        },
        {
          type: "form", label: "Confirmation", layout: ROW,
          fields: [
            { type: "button", name: "popup", text: "In a popup", confirm: true, confirmationMessage: "Do you want to delete everything?" },
            { type: "button", name: "bubble", text: "With a second click", confirm: "click", confirmationMessage: "Click again to delete", theme: "danger" }
          ]
        },
        {
          // See main.ts for the actions
          type: "form", label: "Waiting for the server", layout: ROW,
          fields: [
            { type: "button", name: "wait", text: "Takes two seconds", theme: "primary" },
            { type: "button", name: "fail", text: "Fails after one second" },
            { type: "button", name: "busy", text: "Always busy", busy: true },
            { type: "button", name: "disabled", text: "Disabled", disabled: true }
          ]
        },
        {
          type: "form", label: "Links", layout: ROW,
          fields: [{ type: "link", name: "link", text: "More settings" }, { type: "link", name: "linkIcon", text: "Next", icon: "Forward", iconPosition: "end" }, { type: "link", name: "linkDanger", text: "Delete", theme: "danger", confirm: true }]
        }
      ]
    })
  },
  {
    title: "Display",
    definition: define({
      type: "form",
      layout: TWO_COLUMNS,
      fields: [
        { type: "label", name: "text", label: "Text" },
        { type: "numberFormat", name: "number", label: "Number", useGrouping: true },
        { type: "numberFormat", name: "percent", label: "Percent", style: "percent" },
        { type: "currencyFormat", name: "amount", label: "Amount of money", currency: "EUR" },
        { type: "currencyFormat", name: "amount2", label: "In the format of another country", currency: "JPY", locale: "ja", currencyDisplay: "name" },
        { type: "dateFormat", name: "date", label: "Date", dateStyle: "full" },
        { type: "dateFormat", name: "time", label: "Date and time", dateStyle: "short", timeStyle: "short" },
        { type: "progress", name: "count", label: "Progress as a number", max: 10, format: "count" },
        { type: "template", label: "Template", default: "Content of the application, in the page also a template of Lit" },
        { type: "label", default: "A hint", theme: "warning" },
        { type: "label", default: "Something went wrong", theme: "danger" },
        { type: "image", label: "Image", url: landscape("#93c5fd", "#15803d"), width: "240px", alt: "Hills under a blue sky" }
      ]
    }),
    value: { text: "Only shown, not changed", number: 1234567.89, percent: 0.42, amount: 1299.5, amount2: 98000, date: "2026-12-24", time: "2026-12-24T18:00:00", count: 3 }
  },
  {
    title: "Embedded pages",
    definition: define({
      type: "form",
      layout: ONE_COLUMN,
      fields: [
        { type: "iframe", label: "Another page", url: "libraries.html", height: "320px" },
        // Loaded from YouTube as soon as this example is opened
        { type: "youtube", label: "Video", url: "https://youtu.be/aqz-KE-bpKQ", width: "480px" }
      ]
    })
  },
  {
    title: "More choices",
    definition: define({
      type: "form",
      layout: TWO_COLUMNS,
      fields: [
        { type: "select", name: "city", label: "Groups and descriptions", options: CITIES },
        { type: "select", name: "file", label: "Options from a server", source: "names", helpText: "More are loaded while you scroll or search" },
        { type: "list", name: "cities", label: "Several of a list", multiselect: true, selectAll: true, options: CITIES.map(({ label, value }) => ({ label, value })) },
        { type: "list", name: "icons", label: "List with icons", options: [{ label: "Day", value: "day", icon: "Light mode" }, { label: "Night", value: "night", icon: "Dark mode" }, { label: "Never", value: "never", icon: "Cancel" }] },
        { type: "checkboxes", name: "days", label: "All at once", options: DAYS, layout: "vertical", selectAll: true },
        {
          type: "multipleChoice", name: "plan", label: "With descriptions", layout: "vertical", other: true,
          options: [{ label: "Small", value: "small", description: "For a single person" }, { label: "Large", value: "large", description: "For the whole company" }]
        },
        { type: "checkboxes", name: "horizontal", label: "In a row", options: DAYS, layout: "horizontal" },
        { type: "grid", name: "shifts", label: "Several in each row", multiselect: true, rows: DAYS, columns: SHIFTS },
        { type: "numberUnit", name: "width", label: "Number with a unit", min: 0, buttons: [{ name: "px", text: "px" }, { name: "em", text: "em" }, { name: "%", text: "%" }] },
        { type: "locale", name: "language", label: "Language" },
        { type: "timer", name: "work", label: "Timer in quarters of an hour", roundBy: 900, round: "up" },
        { type: "upload", name: "picture", label: "Only pictures up to 1 MB", accept: ["image/*"], maxSize: 1048576 },
        {
          type: "images", name: "view", label: "Images", multiple: true, columnWidth: 140, maxColumns: 3,
          images: [
            { value: "day", label: "Day", src: landscape("#93c5fd", "#15803d") },
            { value: "evening", label: "Evening", src: landscape("#fdba74", "#7c2d12") },
            { value: "night", label: "Night", src: landscape("#1e3a8a", "#0f172a") }
          ]
        }
      ]
    }),
    value: { city: "hamburg", file: "file-3", cities: ["berlin", "paris"], icons: "day", days: ["mon"], shifts: { mon: ["am", "pm"] }, width: "12px", view: ["evening"] }
  },
  {
    title: "More sections",
    definition: define({
      type: "form",
      layout: { xs: { formatter: "columns", columns: [1], gaps: "wide", padding: "wide" } },
      fields: [
        {
          type: "optionalSection", name: "delivery", label: "One form or the other", control: "checkbox", controlLabel: "Deliver the order",
          layout: INNER, fields: strings("Street"),
          off: { layout: INNER, fields: [{ type: "time", name: "pickup", label: "When do you pick it up?" }] }
        },
        {
          type: "repeatingSection", name: "conditions", label: "List of texts with a separator", plainValues: true, separator: "or", addText: "Add condition", min: 1,
          layout: INNER, fields: [{ type: "string", name: "text", ariaLabel: "Text" }]
        },
        {
          type: "selectableSection", name: "account", label: "Nothing selected at first", control: "multipleChoice", preselect: false, required: true, keepValues: true,
          selections: [
            { label: "I have an account", value: "existing", layout: INNER, fields: [{ type: "email", name: "email", label: "Email" }] },
            { label: "I am new here", value: "new", layout: INNER, fields: strings("Full name") }
          ]
        },
        {
          type: "popupSection", name: "period", label: "Popup that looks like a select", dropdown: true, trigger: { type: "button", text: "Choose a period" },
          layout: ONE_COLUMN, fields: [{ type: "date", name: "from", label: "From" }, { type: "date", name: "to", label: "To" }]
        },
        {
          type: "tabs", name: "tabs", location: "bottom", expand: true,
          selections: [
            { label: "Day", value: "day", icon: "Light mode", layout: ONE_COLUMN, fields: strings("Tabs below the fields") },
            { label: "Night", value: "night", icon: "Dark mode", layout: ONE_COLUMN, fields: strings("With icons") }
          ]
        },
        {
          type: "pages", name: "order", progress: "labels", header: true, height: "26em", cancel: {}, done: { text: "Order now" },
          pages: [
            { label: "Size", value: "size", icon: "Full screen", layout: INNER, fields: [{ type: "number", name: "size", label: "Size", required: true }, { type: "switch", name: "gift", label: "Gift", controlLabel: "It is a gift" }] },
            // Only shown if the switch of the first page is on
            { label: "Card", value: "card", icon: "Copy", visible: { field: "gift", is: true }, layout: INNER, fields: [{ type: "text", name: "greeting", label: "Text of the card" }] },
            { label: "Delivery", value: "delivery", icon: "Forward", layout: INNER, fields: [{ type: "date", name: "day", label: "Day" }] }
          ]
        }
      ]
    }),
    value: { delivery: { on: false }, conditions: ["starts with A", "ends with Z"] }
  },
  {
    title: "More tables",
    definition: define({
      type: "form",
      layout: ONE_COLUMN,
      fields: [
        {
          type: "table", mode: "readonly", name: "products", label: "Wide table with a fixed column", selectable: true, multiselect: true, paging: "buttons", pageLength: 4,
          fields: [
            { type: "label", name: "name", label: "Name" },
            { type: "currencyFormat", name: "price", label: "Price", currency: "EUR" },
            { type: "progress", name: "stock", label: "Stock", max: 100 },
            { type: "dateFormat", name: "ordered", label: "Ordered", dateStyle: "long" },
            { type: "label", name: "supplier", label: "Supplier" }
          ],
          layout: {
            xs: {
              formatter: "table", fixedColumns: 1, rowHeight: "m", vertical: "middle", columns: [
                { field: "name", visible: true, sortable: true, searchable: true, badge: "kind", badgePosition: "description", description: "text", width: { selection: "minmax", value: { minWidth: 14, minWidthUnit: "em" } } },
                { field: "price", visible: true, sortable: true, horizontal: "right", width: { selection: "minmax", value: { minWidth: 8, minWidthUnit: "em" } } },
                { field: "stock", visible: true, sortable: true, width: { selection: "minmax", value: { minWidth: 14, minWidthUnit: "em" } } },
                { field: "ordered", visible: true, sortable: true, width: { selection: "minmax", value: { minWidth: 14, minWidthUnit: "em" } } },
                { field: "supplier", visible: true, sortable: true, searchable: true, width: { selection: "minmax", value: { minWidth: 14, minWidthUnit: "em" } } }
              ]
            }
          },
          items: ["Coffee", "Tea", "Cocoa", "Sugar", "Milk", "Honey", "Jam", "Flour", "Rice"].map((name, i) => ({ id: name, name, kind: i % 2 ? "organic" : "fair", text: `Article ${100 + i}`, price: 2.5 + i * 1.3, stock: 95 - i * 11, ordered: `2026-0${i + 1}-12`, supplier: ["North Trading", "Harbour Goods", "Green Farm"][i % 3] })),
          // Buttons that need a number of selected rows
          actions: [
            { type: "button", name: "order", text: "Order one or more", selection: true, theme: "primary" },
            { type: "button", name: "compare", text: "Compare two", selection: "2" }
          ]
        },
        {
          type: "table", name: "stockItems", label: "Changes of given records", addRows: true, helpText: "The value only has what you have changed, added or removed",
          fields: [{ type: "string", name: "item", label: "Item" }, { type: "switch", name: "active", label: "Active" }, { type: "select", name: "day", label: "Day", options: DAYS }],
          layout: { xs: { formatter: "table", columns: [{ field: "item", visible: true }, { field: "active", visible: true, horizontal: "center" }, { field: "day", visible: true }] } },
          items: [{ id: "a", item: "Bread", active: true, day: "mon" }, { id: "b", item: "Cake", active: false, day: "tue" }]
        },
        {
          type: "table", name: "tags", label: "List of texts", plainValues: true, addRows: true, addText: "Add text", max: 5,
          fields: [{ type: "string", name: "tag", label: "Tag" }]
        },
        { type: "table", mode: "readonly", name: "nothing", label: "Without records", emptyText: "Nothing has been ordered yet", items: [], fields: [{ type: "label", name: "name", label: "Name" }] }
      ]
    }),
    value: { tags: { data: ["new", "important"] } }
  },
  {
    title: "Pictures and signature",
    definition: define({
      type: "form",
      layout: TWO_COLUMNS,
      fields: [
        { type: "imageUpload", name: "photo", label: "Picture", required: true, maxSize: 1048576, helpText: "Pick, drop or paste a picture of up to 1 MB" },
        { type: "imageUpload", name: "cover", label: "Fills the area" },
        { type: "imageUpload", name: "logo", label: "Shows the whole picture", fit: "contain" },
        { type: "imageUpload", name: "banner", label: "With a default, cannot be removed", placeholder: landscape("#93c5fd", "#15803d"), clearable: false },
        { type: "imageUpload", name: "avatar", label: "Small", width: "96px", height: "96px" },
        { type: "imageUpload", name: "missing", label: "Cannot be loaded", height: "96px" },
        { type: "signature", name: "signature", label: "Signature" },
        { type: "signature", name: "small", label: "Small paper", width: "240px", height: "100px" }
      ]
    }),
    value: { cover: landscape("#fdba74", "#7c2d12"), logo: landscape("#93c5fd", "#15803d"), avatar: landscape("#1e3a8a", "#0f172a"), missing: "data:image/png;base64,AAAA" }
  }
]
