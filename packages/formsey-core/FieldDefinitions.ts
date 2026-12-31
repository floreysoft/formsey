import { TemplateResult } from "lit";
import type { IconDrawing } from "./icons";
import { ResponsiveLayout } from "./Layouts";
import type { Rule } from "./Rules";

/** An icon: the name of a registered one, the value of a field of the type `icon` or a template. */
export type IconReference = string | IconDrawing | TemplateResult

/**
 * Field definitions are plain JSON objects that describe a form. `type` selects
 * the component that renders the field, the remaining properties configure it.
 */
export interface Definition {
  type?: string
}
/**
 * Properties shared by all fields.
 *
 * - `name`: key of the value within the enclosing form. Fields without a name do not contribute a value.
 * - `label`: shown above the field
 * - `helpText`: shown below the field. With `helpTextFormat: "html"` links and simple formatting are shown,
 *   everything else is removed
 * - `ariaLabel`: name for assistive technology if there is no visible label
 * - `default`: initial value
 * - `visible`: a {@link Rule} that shows the field depending on other fields. The value of a hidden field is not
 *   part of the value of the form, it comes back together with the field
 */
export interface FieldDefinition extends Definition {
  name?: string
  label?: string | TemplateResult
  helpText?: string | TemplateResult
  helpTextFormat?: "text" | "html"
  ariaLabel?: string
  default?: any
  visible?: boolean | Rule
}

/** A field that arranges nested fields. */
export interface LayoutFieldDefinition extends FieldDefinition {
  layout?: ResponsiveLayout
}

/**
 * A container of fields.
 *
 * - `fields`: the nested fields
 * - `layout`: how to arrange them, per size
 * - `deferLayout`: the enclosing field applies margin, padding and background of the layout
 * - `action`, `method`, `target`: configure the native form submit
 */
export interface FormDefinition extends LayoutFieldDefinition {
  fields: FieldDefinition[]
  target?: "_blank" | "_parent" | "_self" | "_top"
  action?: string
  method?: "GET" | "POST"
  deferLayout?: boolean
}

/** A field the user can interact with. `required` and `disabled` can depend on other fields, see {@link Rule}. */
export interface InteractiveFieldDefinition extends FieldDefinition {
  autofocus?: boolean
  required?: boolean | Rule
  disabled?: boolean | Rule
}

/** A field with a value that can be validated. `customValidity` replaces the validation message of the browser. */
export interface InputFieldDefinition extends InteractiveFieldDefinition {
  customValidity?: string
  readonly?: boolean | Rule
  autocomplete?: "on" | "off" | "additional-name" | "address-level1" | "address-level2" | "address-level3" | "address-level4" | "address-line1" | "address-line2" | "address-line3" | "bday" | "bday-year" | "bday-day" | "bday-month" | "billing" | "cc-additional-name" | "cc-csc" | "cc-exp" | "cc-exp-month" | "cc-exp-year" | "cc-family-name" | "cc-given-name" | "cc-name" | "cc-number" | "cc-type" | "country" | "country-name" | "current-password" | "email" | "family-name" | "fax" | "given-name" | "home" | "honorific-prefix" | "honorific-suffix" | "impp" | "language" | "mobile" | "name" | "new-password" | "nickname" | "organization" | "organization-title" | "pager" | "photo" | "postal-code" | "sex" | "shipping" | "street-address" | "tel-area-code" | "tel" | "tel-country-code" | "tel-extension" | "tel-local" | "tel-local-prefix" | "tel-local-suffix" | "tel-national" | "transaction-amount" | "transaction-currency" | "url" | "username" | "work"
}

/**
 * An item of a menu, see `items` of a button and the function `openMenu`.
 *
 * - `name`: tells the application what has been chosen
 * - `checked`: `true` shows a checkmark. With `false` there is room for one
 * - `shortcut`: shown after the text, e.g. "Ctrl+C". The key itself is up to the application
 * - `group`: neighbouring items with the same group get a common heading
 * - `separator`: a line instead of an item. Lines at the ends and next to each other are left out
 */
export interface MenuItem {
  name?: string
  text?: string
  icon?: IconReference
  checked?: boolean
  disabled?: boolean
  shortcut?: string
  tooltip?: string
  group?: string
  separator?: boolean
}

/**
 * A button. `icon` is the name of a registered icon, a picked one or a template, shown before
 * the text or with `iconPosition: "end"` after it.
 *
 * `confirm` asks for confirmation before the click event is fired: `true` or
 * `"popup"` in a popup, `"click"` by the button itself, which blinks in red and
 * needs a second click. `confirmationMessage` is the question, in the second case
 * in a bubble next to the button until then.
 *
 * With `buttonType: "menu"` the button opens a menu with its `items`. They are read when the menu opens, a function is
 * asked for them each time. Choosing an item fires the click event with its name after the one of the button, e.g. `file.copy`, and the
 * item as value.
 *
 * `theme`: `primary` for the main action, `warning` and `danger` for actions with consequences, e.g. deleting,
 * `success` for a button that shows for a moment that its action has worked.
 *
 * `busy` shows that the action is still going on. Clicks do nothing, but other than with `disabled` the button keeps the focus.
 * With `FieldClickEvent.waitUntil` the button does this by itself.
 */
export interface ButtonFieldDefinition extends InteractiveFieldDefinition {
  text?: string | TemplateResult
  icon?: IconReference
  iconPosition?: "start" | "end"
  tooltip?: string
  buttonType?: "button" | "submit" | "reset" | "menu"
  items?: MenuItem[] | (() => MenuItem[])
  align?: "left" | "center"
  theme?: "default" | "primary" | "success" | "warning" | "danger",
  classes?: string
  busy?: boolean
  confirm?: boolean | "popup" | "click"
  confirmationMessage?: string
  /** The button opens something: `false` while it is closed, `true` while it is open. Set by a `popupSection` with `dropdown`. */
  expanded?: boolean
}

/**
 * Text that can be clicked, for actions that are less important than those of buttons, e.g. to show more settings.
 * Has the options of a button. `align` is its place in the room of the field, default `left`.
 */
export interface LinkFieldDefinition extends Omit<ButtonFieldDefinition, "align" | "expanded"> {
  align?: "left" | "center" | "right"
}

/** Displays an image. With a `name` the value of the form is the address, `url` is used as long as there is none. With `width` and `height` the image fills this area, what does not fit is cut off. */
export interface ImageFieldDefinition extends FieldDefinition {
  url?: string
  alt?: string
  width?: string
  height?: string
  align?: string
}

export interface YouTubeFieldDefinition extends FieldDefinition {
  url: string
  width?: string
  align?: string
}

/**
 * Embeds another page. `url` has to be a web address, `label` or `ariaLabel` describe the page.
 * With `height: "auto"` it is as high as its content. The browser only tells the height of pages of the same
 * server, others have the default height.
 */
export interface IframeFieldDefinition extends FieldDefinition {
  url: string
  width?: string
  height?: string
  align?: string
}

/** A boolean field. `controlLabel` is shown next to the control. */
export interface SwitchFieldDefinition extends InputFieldDefinition {
  controlLabel?: string
  default?: boolean
}

/** `icon` is shown before the `controlLabel`. */
export interface CheckboxFieldDefinition extends SwitchFieldDefinition {
  icon?: IconReference
  indeterminate?: boolean
}

/** `prefix` and `suffix` are texts within the input that are not part of the value, e.g. a unit. */
export interface NumberFieldDefinition extends InputFieldDefinition {
  prefix?: string
  suffix?: string
  min?: number
  max?: number
  step?: number
}

export interface NumberUnitFieldDefinition extends NumberFieldDefinition, ToggleFieldDefinition {
}

/**
 * A single line text field. Also used by the email, phone, url, search and password types.
 * `prefix` and `suffix` are texts within the input that are not part of the value, e.g. the beginning of an address.
 */
export interface StringFieldDefinition extends InputFieldDefinition {
  prefix?: string
  suffix?: string
  placeholder?: string
  pattern?: string
  minlength?: number
  maxlength?: number
  default?: string
  autoselect?: boolean
}

/**
 * A read only field that displays its value.
 *
 * - `theme`: with `success`, `warning` or `danger` in a box of that color
 * - `wrap`: `wrap` breaks long texts, `lines` also keeps the line breaks of the text
 */
export interface LabelFieldDefinition extends FieldDefinition {
  theme?: "default" | "success" | "warning" | "danger"
  locale?: string
  wrap?: "wrap" | "nowrap" | "lines"
}

/** Displays a number formatted with `Intl.NumberFormat`. */
export interface NumberFormatFieldDefinition extends LabelFieldDefinition {
  locale?: string
  style?: Intl.NumberFormatOptions["style"]
  notation?: string
  signDisplay?: "auto" | "never" | "always" | undefined
  useGrouping?: boolean
}

/**
 * Displays the value as a bar, e.g. how many files have been copied.
 *
 * - `max`: the value of a full bar, 1 by default
 * - `format`: the text next to the bar: "percent" (default), "count" like "3 of 10" or "none"
 * - `theme`: the color of the bar, e.g. `warning` if little is left
 */
export interface ProgressFieldDefinition extends LabelFieldDefinition {
  max?: number
  format?: "percent" | "count" | "none"
}

/** Displays an amount formatted with `Intl.NumberFormat`. `currency` is an ISO 4217 code. */
export interface CurrencyFormatFieldDefinition extends NumberFormatFieldDefinition {
  locale?: string
  style?: Intl.NumberFormatOptions["style"]
  currency?: string
  currencyDisplay?: Intl.NumberFormatOptions["currencyDisplay"]
  currencySign?: Intl.NumberFormatOptions["currencySign"]
}
/** Displays a date formatted with `Intl.DateTimeFormat`. */
export interface DateFormatFieldDefinition extends LabelFieldDefinition {
  locale?: string
  style?: string
  dateStyle?: "short" | "long" | "full" | "medium"
  timeStyle?: "short" | "long" | "full" | "medium"
  notation?: string
}
/**
 * File upload. The value is a list of files with their content as data URL
 * (`data`) or, if `uploadUrl` is set, with the key returned by the server (`key`).
 *
 * - `uploadUrl`: each file is sent to this URL as soon as it has been picked, as
 *   `multipart/form-data` POST with the single part `file`. The server answers
 *   with status 2xx and the key of the stored file as plain text (UTF-8)
 * - `accept`: accepted file types, e.g. `[".pdf", "image/*"]`. Also checked for dropped files
 * - `maxSize`: maximum size of a file in bytes
 * - `maxFiles`: maximum number of files if `multiple` is set
 */
export interface UploadFieldDefinition extends InputFieldDefinition {
  multiple?: boolean
  accept?: string[]
  capture?: string
  maxSize?: number
  maxFiles?: number
  uploadUrl?: string
}

/**
 * A single picture, which is shown in the area where it is picked, dropped or pasted. The value is
 * its address: a data URL or, if `uploadUrl` is set, the address of the uploaded file.
 *
 * - `uploadUrl`: the picture is sent to this URL as soon as it has been picked, see {@link UploadFieldDefinition}
 * - `keyUrl`: makes an address of the key returned by the server, e.g. `"https://host/bucket/{key}"`. Without `{key}`
 *   the key is appended. Without `keyUrl` the answer of the server is the address
 * - `accept`: accepted file types, default `["image/*"]`. Also checked for dropped and pasted files
 * - `maxSize`: maximum size of the file in bytes
 * - `width`, `height`: CSS sizes of the area, by default as wide as the field and `"160px"` high
 * - `fit`: `"cover"` (default) fills the area and cuts off what is outside, `"contain"` shows the whole picture
 * - `placeholder`: address of a picture that is dimly shown as long as there is no other
 * - `clearable`: whether the picture can be removed, default true. It can always be replaced
 */
export interface ImageUploadFieldDefinition extends InputFieldDefinition {
  uploadUrl?: string
  keyUrl?: string
  accept?: string[]
  capture?: string
  maxSize?: number
  width?: string
  height?: string
  fit?: "cover" | "contain"
  placeholder?: string
  clearable?: boolean
}

export interface TextFieldDefinition extends StringFieldDefinition {
}

export interface DateFieldDefinition extends InputFieldDefinition {
  min?: string
  max?: string
  step?: number
  placeholder?: string
}

/** Hours, minutes and seconds. The value is a text like `"01:30:00"`. */
export interface DurationFieldDefinition extends InputFieldDefinition {
}

/** The value of a timer: when it has been started for the first time (ISO 8601, UTC) and the measured time as `"hh:mm:ss"`. */
export interface TimerValue {
  start: string
  duration: string
}

/**
 * A stopwatch. The value is a {@link TimerValue}.
 *
 * - `autostart`: starts as soon as the field is shown
 * - `editable`: the user can enter the time while the timer is not running
 * - `roundBy`: rounds the duration to a multiple of this number of seconds, e.g. 900 for quarters of an hour
 * - `round`: how to round, default `"closest"`
 */
export interface TimerFieldDefinition extends InputFieldDefinition {
  autostart?: boolean
  editable?: boolean
  roundBy?: number
  round?: "closest" | "up" | "down"
}

/** Selects a whole number from `min` (default 1) to `max` (default 5). `minLabel` and `maxLabel` describe the ends. */
export interface ScaleFieldDefinition extends InputFieldDefinition {
  min?: number
  max?: number
  minLabel?: string
  maxLabel?: string
}

/**
 * A choice of a list, select, checkboxes or multiple choice field. In `list`, `select` and `combobox`
 * neighbouring options with the same `group` get a common heading. Checkboxes and multiple choice show the
 * `description` below the label. `visible` offers an option depending on other fields, see {@link Rule}.
 */
export interface Option {
  label: string
  value: string
  icon?: IconReference
  description?: string
  group?: string
  visible?: boolean | Rule
}

export interface Image {
  value: string
  label?: string
  src?: string
  alt?: string
}

export interface ImagesFieldDefinition extends InputFieldDefinition {
  multiple?: boolean
  columnWidth?: number,
  minColumns?: number,
  maxColumns?: number,
  images: Image[]
}

/** Picks one of several thousand icons, `placeholder` is shown without a value. The value contains the drawing. */
export interface IconFieldDefinition extends InputFieldDefinition {
  placeholder?: string
}

/**
 * Selects one (or with `multiselect` several) of the options. A search box is shown above `searchThreshold` options.
 * `selectAll` adds a checkbox for all (found) options.
 *
 * - `options`: the options. With a `source` they come first
 * - `source`: name of a source registered with `registerDataSource` that returns options. It gets the entered text
 *   as `search` if it has more options than it has returned, and `keys` to find the label of a stored value
 * - `parameters`: handed over to the source. The options are loaded again if they change, and the value is removed
 */
export interface ListFieldDefinition extends InputFieldDefinition {
  options?: Option[]
  source?: string | DataSource
  parameters?: { [key: string]: any }
  max?: number
  searchThreshold?: number
  hideCheckmark?: boolean
  multiselect?: boolean
  selectAll?: boolean
  query?: string
}

/** What a {@link DataSource} needs to know. */
export interface DataQuery {
  /** The text to search for in all columns, undefined without a search. */
  search?: string
  /** The texts to search for in single columns. */
  filters?: { [field: string]: string }
  /** The `parameters` of the definition, e.g. the selected folder. */
  parameters?: { [key: string]: any }
  /** The column the user has selected for sorting, undefined for the order of the source. */
  sortedBy?: string
  sortDirection?: "ascending" | "descending"
  /** Only the records with these keys are needed, to show the names of what has been picked before. */
  keys?: (string | number)[]
  /** The opened item of a `tree`, undefined for the first level. */
  parent?: any
  /** The cursor returned with the previous page, undefined for the first page. */
  cursor?: string
  /** Number of records that have been returned before. */
  start: number
  /** How many records to return. The source may return another number. */
  length: number
  /** Aborted if the result is not needed anymore. */
  signal: AbortSignal
}

/** Part of the records. There is another page if `more` is true or, without `more`, if there is a `cursor`. */
export interface DataPage<T = any> {
  items: T[]
  cursor?: string | null
  more?: boolean
}

/** Loads records. Provided by the application, see `registerDataSource`. */
export type DataSource<T = any> = (query: DataQuery) => Promise<DataPage<T>>

/** Changes the buttons of a row by their name, `false` hides a button. Part of a record. */
export interface RowActions {
  [name: string]: Partial<ButtonFieldDefinition> | false
}

/** A record of a `table`. */
export interface TableRecord {
  [key: string]: any
  rowActions?: RowActions
}

/**
 * An item of a `tree`.
 *
 * - `hasChildren`: the children are loaded from the source when the item is opened
 * - `open`: shows the children from the beginning
 * - `more`: `children` are only the first ones. The source is asked for the others with their number as `start` and
 *   with `cursor`, like for the next page
 * - `selectable`: `false` for items that only group others
 * - `color`: color of the icon
 * - `draggable`: `false` for an item that cannot be dragged, `true` for one with children. Needs `draggable` of the tree
 * - `itemActions`: buttons at the end of the line. They fire the click event of their name with the item as value.
 *   They do not open a menu with `items`, the application can do it with `openMenu`
 */
export interface TreeItem {
  [key: string]: any
  id: string
  label: string
  icon?: IconReference
  color?: string
  badge?: string
  children?: TreeItem[]
  hasChildren?: boolean
  open?: boolean
  more?: boolean
  cursor?: string
  selectable?: boolean
  draggable?: boolean
  itemActions?: ButtonFieldDefinition[]
}

/**
 * Nested items, e.g. folders, of which one can be selected. The value is the
 * `id` of the item.
 *
 * - `items`: the first level. Without it the source is asked for it as well
 * - `source`: name of a source registered with `registerDataSource`. It gets the opened item as `parent`
 * - `parameters`: handed over to the source. The items are loaded again if they change
 * - `preselect`: selects the first item
 * - `height`: the tree scrolls in a box of this height, otherwise with the page
 * - `selectOnFocus`: with `false` the arrow keys only move the focus. A click, Enter or the space bar chooses an item
 *   and fires the click event `accept` with it, also if it is selected already, e.g. to close a popup
 * - `singleOpen`: opening an item closes the others of the same level
 * - `draggable`: items without children can be dragged out of the tree, by a finger after it has been held for a moment.
 *   Fires the event `drag`, see `FieldDragEvent`, also if the tree is removed meanwhile. Offer the same without
 *   dragging, e.g. with `accept`
 */
export interface TreeFieldDefinition extends InputFieldDefinition {
  items?: TreeItem[]
  source?: string | DataSource<TreeItem>
  parameters?: { [key: string]: any }
  preselect?: boolean
  pageLength?: number
  height?: string
  emptyText?: string
  selectOnFocus?: boolean
  singleOpen?: boolean
  draggable?: boolean
}

/** Selects any number of the options. `other` adds a free text choice, `selectAll` a checkbox for all options. */
export interface CheckboxesFieldDefinition extends InputFieldDefinition {
  options: Option[]
  layout?: "horizontal" | "vertical"
  other?: boolean
  selectAll?: boolean
}

/**
 * Selects one (or with `multiselect` several) of the columns in each row. The
 * value has a key for each row that has been answered. If the field is
 * required, all rows are.
 */
export interface GridFieldDefinition extends InputFieldDefinition {
  rows: Option[]
  columns: Option[]
  multiselect?: boolean
}

export interface PanelFieldDefinition extends FormDefinition {
  icon?: IconReference
}

export interface ResponsivePanelFieldDefinition extends FieldDefinition {
  reverse?: boolean
  first: PanelFieldDefinition
  second: PanelFieldDefinition
}
/**
 * A form the user can add repeatedly. The value is an array with one entry per
 * repetition. Without `min` and `max` the number is not limited. The order can be
 * changed, unless `sortable` is `false`. `separator` is a text between the
 * entries, e.g. "or", `addText` one next to the plus that adds an entry. With `disabled` or `readonly` entries can neither be added,
 * removed nor moved, the fields within them keep their own state.
 */
export interface RepeatingFieldDefinition extends FormDefinition {
  /** With a single field: the value is a list of its values instead of objects. */
  plainValues?: boolean
  min?: number
  max?: number
  required?: boolean
  sortable?: boolean
  separator?: string
  addText?: string
  disabled?: boolean | Rule
  readonly?: boolean | Rule
}

/** A form that is shown while its `value` is selected. */
export interface Selection extends FormDefinition {
  label: string
  value: string
  icon?: IconReference
}

/**
 * Shows one of several forms depending on a selection. The selected value is
 * stored in the value of the section under `key`.
 *
 * - `preselect`: `false` if nothing is selected at first. With `required` the user has to choose
 * - `keepValues`: the value also has what has been entered for the other selections
 */
export interface SelectableSectionFieldDefinition extends InputFieldDefinition {
  selections: Selection[]
  control?: "list" | "multipleChoice" | "select"
  key?: string,
  layout?: ResponsiveLayout
  preselect?: boolean
  keepValues?: boolean
}
/** Shows one of several forms in tabs. */
export interface TabsFieldDefinition extends InputFieldDefinition {
  selections: Selection[]
  location?: "top" | "bottom"
  expand?: boolean
}
/** One of the forms of `pages`. Pages without a name are told apart by their `value` or `label`. */
export interface Page extends FormDefinition {
  label?: string
  value?: string
  icon?: IconReference
}

/**
 * Shows forms one after the other, like a wizard. The user can go on once the
 * page is valid.
 *
 * - `pages`: a form for each page. `label` is shown above the fields, `helpText` below.
 *   Pages whose `visible` is `false` or a rule that is not true are skipped
 * - `progress`: shows the current page as dots (default) or as a list of the labels
 * - `header`: shows the `label` and `icon` of the current page as a title bar. A dialog
 *   around it needs no title of its own
 * - `height`: a fixed height, e.g. `"30em"`. The pages are scrolled, title and buttons stay in place
 * - `cancel`: adds a button on the left that fires a click event. It is up to the application what happens
 * - `cancelPosition`: with `end` the button is the last one on the right and the dots are on the left
 * - `back`, `next`, `done`: change the buttons, e.g. their `text`. `disabled`
 *   locks a button. `done: false` hides the button of the last page,
 *   `buttonType: "submit"` lets it submit the form
 */
export interface PagesFieldDefinition extends InputFieldDefinition {
  pages: Page[]
  progress?: "dots" | "labels" | "none"
  header?: boolean
  height?: string
  cancel?: Partial<ButtonFieldDefinition>
  cancelPosition?: "start" | "end"
  back?: Partial<ButtonFieldDefinition>
  next?: Partial<ButtonFieldDefinition>
  done?: Partial<ButtonFieldDefinition> | false
}
/** A group of buttons of which one is selected. The value is the name of the selected button. */
export interface ToggleFieldDefinition extends InputFieldDefinition {
  buttons: ButtonFieldDefinition[]
}

/**
 * Records in rows and columns with sorting, searching, selection and paging.
 *
 * What the user can do:
 *
 * - `mode`: `edit` (default) shows inputs, `readonly` only the values. The value has the same format
 * - `selectable`: rows can be selected, one of them with `readonly`, unless there is `multiselect`.
 *   `preselect` selects the first one
 * - `selectOnFocus`: with `false` the arrow keys only move the focus. A click, Enter or the space bar chooses a row
 *   and fires the click event `accept` with it, also if it is selected already. Not with several selected rows
 * - `required`: there has to be at least one row or, with `readonly`, a selected one
 *
 * Only for `edit`:
 *
 * - `addRows`: rows can be added and removed, limited by `min` and `max`. New rows start with the defaults of the fields
 * - `addText`: a text next to the plus that adds a row
 * - `sortable`: `false` if the user must not move rows. Only rows in the `data` of the value can be moved
 *
 * `plainValues`: with a single field, the `data` of the value is a list of its values instead of records
 *
 * Where the records come from, apart from the `data` of the value:
 *
 * - `items`: part of the definition
 * - `source`: name of a source registered with `registerDataSource`. `parameters` are handed over to it.
 *   The records are loaded again if they change
 * - `key`: path of the unique key within the record, by default `id`
 *
 * How they are displayed:
 *
 * - `layout`: the columns. Without it every field gets a column, without `fields` it is the `label` of the record
 * - `search`: an icon in front of the first name in the header opens a search field for all columns. Columns that are
 *   `searchable` have an icon and a field of their own instead. `query` searches from the outside
 * - `group`: path of a text. Neighbouring rows with the same text get a common heading
 * - `paging`: `scroll` shows more rows at the end, `buttons` one page at a time. By default `scroll` with a `source`
 * - `height`: the table scrolls in a box of this height, otherwise with the page
 * - `followEnd`: for logs and messages in a box with a `height`. It starts at the end, and as long as the last row is
 *   visible, it stays visible when rows are added. Nothing moves if the user has scrolled up
 * - `rowActions`: buttons in each row. `rowActions` of a record changes them. They do not open a menu with `items`, the
 *   application can do it with `openMenu`
 * - `actions`: buttons below the table, `selections` the ones for the selected rows. See {@link SelectionRule}
 */
export interface TableFieldDefinition extends InputFieldDefinition {
  mode?: "edit" | "readonly"
  fields?: FieldDefinition[]
  layout?: ResponsiveLayout
  plainValues?: boolean
  addRows?: boolean
  addText?: string
  min?: number
  max?: number
  sortable?: boolean
  items?: TableRecord[]
  source?: string | DataSource<TableRecord>
  parameters?: { [key: string]: any }
  key?: string
  selectable?: boolean
  multiselect?: boolean
  preselect?: boolean
  selectOnFocus?: boolean
  search?: boolean
  query?: string
  group?: string
  paging?: "scroll" | "buttons"
  pageLength?: number
  height?: string
  followEnd?: boolean
  emptyText?: string
  rowActions?: ButtonFieldDefinition[]
  actions?: ((ButtonFieldDefinition | DialogSectionFieldDefinition) & SelectionRule)[]
  selections?: (DialogSectionFieldDefinition & SelectionRule)[]
}

/**
 * A form that is only shown, and only contributes a value, while a checkbox or switch is on.
 *
 * `off` is another form for the time it is off. The section always has a value then, which contains
 * under `key` (by default `on`) whether it is on.
 */
export interface OptionalSectionFieldDefinition extends InputFieldDefinition {
  control: "checkbox" | "switch"
  controlLabel?: string
  fields: FieldDefinition[]
  layout?: ResponsiveLayout
  off?: { fields: FieldDefinition[], layout?: ResponsiveLayout }
  key?: string
}

/**
 * A form that opens in a popup next to a trigger button.
 *
 * - `dropdown`: the trigger looks like a `select`. It fills the width, has an arrow and cuts off a long text. The label
 *   is read in front of its text. The popup is as wide as the trigger, unless there is a `width`
 * - `maxHeight`: a higher popup is scrolled, e.g. `"60vh"`. By default it uses the whole room next to the trigger
 */
export interface PopupSectionFieldDefinition extends FormDefinition, InteractiveFieldDefinition {
  trigger?: ButtonFieldDefinition
  width?: string,
  focus?: string
  dropdown?: boolean
  maxHeight?: string
}

/** A form that opens in a modal dialog. Cancelling restores the value from before the dialog was opened. */
export interface DialogSectionFieldDefinition extends Omit<PopupSectionFieldDefinition, "dropdown" | "maxHeight"> {
  header?: string
  heightUnit?: "em" | "px"
  actions?: DialogAction[],
  height?: string
}

/** A button of a dialog. With `closes: false` it only fires its event, the dialog stays open. See also `FieldClickEvent.waitUntil`. */
export interface DialogAction extends ButtonFieldDefinition {
  closes?: boolean
}

/**
 * How many records have to be selected before a button can be used: `true` for at least one, or a text with
 * the number: `"2"`, `">1"`, `"<5"`, `"1-3"` or `"%2"` for a multiple of 2.
 */
export interface SelectionRule {
  selection?: boolean | string
}

/** An additional button of the dialog of a `picker`. */
export interface PickerAction extends ButtonFieldDefinition, SelectionRule {
}

/**
 * Shows the picked record and a dialog to pick another one. The value is the
 * key of the record, with `multiselect` a list of keys.
 *
 * - `source`, `parameters`, `items`, `key`, `fields`, `layout`, `search`, `group`, `pageLength`, `emptyText`: the records,
 *   like those of a `table`. The first column has the name and the icon of the picked record.
 *   The source is asked with `keys` for the names of keys it has not returned yet
 * - `folders`: a `tree` next to the records. The source gets the `id` of the selected folder as `parameters.folder`.
 *   The first folder is selected unless `preselect` is false
 * - `actions`: additional buttons of the dialog. They fire a click event and keep the dialog open. Its value is
 *   `{ folder, items }`, the selected folder and records
 * - `title`: heading of the dialog, by default the label. `placeholder`: text of the button as long as nothing is picked
 * - `dialogLayout`: arranges the fields `folder` and `records` in the dialog, for each size of the dialog. By default they
 *   are side by side with a divider the user can drag, or on top of each other if there is not enough room
 * - `width`: of the dialog. `height`: of the records and folders in it, `height` of `folders` replaces it for the tree
 */
export interface PickerFieldDefinition extends InputFieldDefinition, Pick<TableFieldDefinition, "source" | "parameters" | "items" | "key" | "fields" | "layout" | "search" | "group" | "pageLength" | "emptyText" | "multiselect"> {
  folders?: Omit<TreeFieldDefinition, "type" | "name">
  actions?: PickerAction[]
  title?: string
  placeholder?: string
  dialogLayout?: ResponsiveLayout
  width?: string
  height?: string
}

/**
 * A sheet of paper to sign on, in the middle of the field. The value is a PNG as data URL with nothing but what has been drawn.
 *
 * - `width`, `height`: CSS sizes of the paper, default `"480px"` and `"160px"`. It is never wider than the field
 */
export interface SignatureFieldDefinition extends InputFieldDefinition {
  width?: string
  height?: string
}

/** Two forms separated by a draggable splitter. */
export interface SplitPanelDefinition extends FieldDefinition {
  direction?: "horizontal" | "vertical"
  first: FormDefinition
  second: FormDefinition
}

/** The value of a table. */
export interface Records {
  /** The records of the user. With `items` or a `source` only those that have been added. */
  data?: TableRecord[]
  /** Records of `items` or the `source` as they are after the changes of the user, by key. */
  changes?: { [key: string]: TableRecord }
  /** Keys of records of `items` or the `source` that have been removed. */
  removed?: (string | number)[]
  /** Keys of the selected records. Records in `data` without a key have their position instead. */
  selections?: (string | number)[]
}