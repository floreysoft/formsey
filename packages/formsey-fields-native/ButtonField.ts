import { ButtonFieldDefinition, createField, customField, FieldClickEvent, getLibrary, joinPath, LabeledField, MenuItem, PopupSectionFieldDefinition, resolveIcon, showFailure, translate } from '@formsey/core';
import { html, TemplateResult } from "lit";
import { state } from "lit/decorators.js";
import { classMap } from 'lit/directives/class-map.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { ICON_EXPAND } from './helpers';
import './LabelField';
import { Menu, openMenu } from './Menu';
import './PopupSectionField';

/** How long the button waits for the second click. */
const CONFIRMATION_TIME = 5000
/** The second click of a double click does not count. */
const DOUBLE_CLICK_TIME = 300
/** Distance between the button and its question in px, with room for the arrow, and the one to the edges of the window. */
const GAP = 9, EDGE = 8

/**
 * `<formsey-button>`, field type `button`: A button. Fires a click event with
 * its path and submits or resets the form depending on `buttonType`. With
 * `confirm` the user has to confirm the action first, in a popup or with a
 * second click. With `buttonType: "menu"` it opens a menu with its `items`.
 *
 * The button shows that it is busy as long as the listeners of the event need,
 * see `FieldClickEvent.waitUntil`, and an error if they fail.
 */
@customField("formsey-button")
export class ButtonField extends LabeledField<ButtonFieldDefinition, void> {
  static group = true

  /** The next click confirms the action. */
  @state()
  protected confirming = false

  /** Whether the menu is open. */
  @state()
  protected menuOpen = false

  /** What the button is waiting for. */
  @state()
  protected work: Promise<unknown> | undefined

  /** Why the last click has failed. */
  @state()
  private failure: string | undefined

  private confirmationTimer: ReturnType<typeof setTimeout> | undefined
  private confirmingSince = 0
  /** The next time the question is placed. */
  private frame = 0

  /** The control. */
  get button(): HTMLElement | null {
    return this.renderRoot.querySelector("button")
  }

  renderField() {
    if (this.definition) {
      if (this.definition.confirm && !this.confirmsItself && !this.menuItems) {
        return createField({ library: this.library, context: this.context, settings: this.settings, definition: this.createConfirmation(), parentPath: this.parentPath, clickHandler: this.popupClicked })
      }
      return this.renderButton()
    }
  }

  /** Renders the button itself. Overridden by other libraries. */
  protected renderButton(): TemplateResult {
    const { buttonType, autofocus, icon, iconPosition, expanded } = this.definition!
    const dropdown = expanded !== undefined, menu = !!this.menuItems
    const image = this.busy ? html`<span class="spinner"></span>` : resolveIcon(icon)
    const type = buttonType == "submit" || buttonType == "reset" ? buttonType : "button"
    const { text, busy, classes } = this
    const content = !text ? undefined : dropdown ? html`<span class="text">${text}</span>` : html`<span>${text}</span>`
    return html`<button class=${classMap(classes)} type=${type} aria-label=${ifDefined(this.accessibleName)} aria-describedby=${ifDefined(this.describedBy)} aria-haspopup=${ifDefined(menu ? "menu" : dropdown ? "dialog" : undefined)} aria-expanded=${ifDefined(menu || dropdown ? ((menu ? this.menuOpen : expanded) ? "true" : "false") : undefined)} aria-busy=${ifDefined(busy || undefined)} aria-disabled=${ifDefined(busy || undefined)} @click=${this.clicked} @keydown=${this.keyDown} @focus=${this.focused} @blur=${this.blurred} ?disabled=${this.disabled} ?autofocus=${autofocus} title=${ifDefined(this.tooltip)}>${iconPosition == "end" ? [content, image] : [image, content]}${dropdown || menu && text ? ICON_EXPAND : undefined}</button>${this.renderStatus()}`;
  }

  /** The field type. An element that is used directly needs none in its definition. */
  protected get fieldType(): string {
    return this.definition!.type || "button"
  }

  protected get classes(): Record<string, boolean> {
    const { align, theme, expanded } = this.definition!, { confirming, busy } = this
    return { left: align == "left", primary: theme == "primary", success: theme == "success", warning: theme == "warning", danger: theme == "danger", confirming, busy, dropdown: expanded !== undefined }
  }

  /** Tells screen readers that a second click is needed. Everybody else sees the question in a bubble, so the button keeps its text and size. */
  protected renderStatus(): TemplateResult | undefined {
    return this.confirmsItself ? html`<span class="hint" role="status">${this.confirming ? this.confirmation : ""}</span>${this.confirming ? html`<span class="question" popover="manual" aria-hidden="true">${this.definition!.confirmationMessage || translate("formsey.confirmQuestion")}</span>` : undefined}` : undefined
  }

  protected renderFooter(): TemplateResult | undefined {
    return this.failure ? html`<div class="lfet line" id=${this.footerId} role="alert"><div>${this.failure}</div></div>` : super.renderFooter()
  }

  protected get describedBy(): string | undefined {
    return this.failure ? this.footerId : super.describedBy
  }

  /** The button is waiting for the listeners of the last click, or the application says so. */
  protected get busy(): boolean {
    return !!this.work || !!this.definition?.busy
  }

  protected get confirmsItself(): boolean {
    return this.definition?.confirm === "click" && !this.menuItems
  }

  /** What the button shows in its menu, undefined if it has none. */
  protected get menuItems(): MenuItem[] | (() => MenuItem[]) | undefined {
    const { buttonType, items } = this.definition || {}
    return buttonType == "menu" ? items : undefined
  }

  protected get text(): string | TemplateResult | undefined {
    return this.definition!.text
  }

  protected get tooltip(): string | undefined {
    return this.confirming ? this.confirmation : this.definition?.tooltip
  }

  private get confirmation(): string {
    return this.definition?.confirmationMessage || translate("formsey.confirmAgain")
  }

  protected updated(changed: Map<PropertyKey, unknown>) {
    super.updated(changed)
    if (changed.has("failure")) {
      this.keepSize()
    }
    if (changed.has("confirming")) {
      cancelAnimationFrame(this.frame)
      this.placeQuestion()
    }
  }

  /** Above the button, or below it without room there. It follows the button as long as it is shown. */
  private placeQuestion = () => {
    const bubble = this.renderRoot.querySelector<HTMLElement>(".question"), { button } = this
    if (!bubble?.isConnected || !button) {
      return
    }
    if (!bubble.matches(":popover-open")) {
      bubble.showPopover()
    }
    const { left, top, bottom, width } = button.getBoundingClientRect(), { offsetWidth, offsetHeight } = bubble
    const center = left + width / 2, below = top < offsetHeight + GAP + EDGE
    const start = Math.max(EDGE, Math.min(center - offsetWidth / 2, document.documentElement.clientWidth - EDGE - offsetWidth))
    bubble.classList.toggle("below", below)
    bubble.style.left = `${start}px`
    bubble.style.top = `${below ? bottom + GAP : top - offsetHeight - GAP}px`
    bubble.style.setProperty("--fs-arrow", `${center - start}px`)
    this.frame = requestAnimationFrame(this.placeQuestion)
  }

  /** An error that is longer than the button makes the field wider, but not the button. It stays where it was. */
  private keepSize() {
    const { button } = this, message = this.failure && this.renderRoot.querySelector<HTMLElement>(".lfet.line")
    if (!button) {
      return
    }
    button.style.alignSelf = ""
    if (message) {
      message.style.display = "none"
      const before = button.getBoundingClientRect()
      message.style.display = ""
      const { left, right, width } = button.getBoundingClientRect()
      if (width - before.width >= 1) {
        const [start, end] = [before.left - left < 1, right - before.right < 1]
        button.style.alignSelf = start == end ? "center" : start == (getComputedStyle(this).direction != "rtl") ? "start" : "end"
      }
    }
  }

  protected willUpdate() {
    if (this.confirming && (this.disabled || !this.confirmsItself)) {
      this.stopConfirming()
    }
    if (this.menuOpen && (this.disabled || this.busy || !this.menuItems)) {
      // Nothing can be chosen anymore
      this.querySelector<Menu>("formsey-menu")?.close(true)
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    this.stopConfirming()
  }

  /** Buttons that only show an icon need a name. The text of a dropdown is its value. */
  protected get accessibleName(): string | undefined {
    const { text, ariaLabel, tooltip, label, icon, name, expanded } = this.definition || {}
    return text ? expanded === undefined ? undefined : ariaLabel || undefined : ariaLabel || tooltip || (typeof label == "string" ? label : undefined) || (typeof icon == "string" ? icon : name)
  }

  /** A native submit or reset button does its work after the event has been handled. */
  protected clicked(e: Event) {
    e.stopPropagation()
    if (this.busy || !this.confirmed()) {
      e.preventDefault()
    } else if (this.menuItems) {
      this.openMenu(this.menuItems)
    } else {
      this.send()
    }
  }

  /** Opens the menu, or closes it if it is open. */
  private async openMenu(items: MenuItem[] | (() => MenuItem[])) {
    this.menuOpen = true
    let item: MenuItem | undefined
    try {
      item = await openMenu(items, this.button!, { container: this })
    } finally {
      this.menuOpen = false
    }
    if (item) {
      this.send(item)
    }
  }

  /** Whether the action can start. Otherwise the button asks for a second click. */
  private confirmed(): boolean {
    if (!this.confirmsItself) {
      return true
    }
    if (this.confirming) {
      if (performance.now() - this.confirmingSince < DOUBLE_CLICK_TIME) {
        return false
      }
      this.stopConfirming()
      return true
    }
    this.confirming = true
    this.failure = undefined
    this.confirmingSince = performance.now()
    this.confirmationTimer = setTimeout(() => this.stopConfirming(), CONFIRMATION_TIME)
    return false
  }

  private stopConfirming() {
    clearTimeout(this.confirmationTimer)
    this.confirming = false
  }

  protected blurred(e: Event) {
    this.stopConfirming()
    super.blurred(e)
  }

  protected keyDown(e: KeyboardEvent) {
    if (this.menuItems && (e.key == "ArrowDown" || e.key == "ArrowUp")) {
      e.preventDefault()
      this.clicked(e)
    }
    if (!this.confirming) {
      return
    }
    if (e.key == "Escape") {
      // Does not close the dialog as well
      e.preventDefault()
      e.stopPropagation()
      this.stopConfirming()
    } else if (e.repeat) {
      // Keeping the key pressed is no confirmation
      e.preventDefault()
    }
  }

  /** Tells the application about a click on the button or on an item of its menu. */
  private send(item?: MenuItem) {
    this.failure = undefined
    const event = item ? new FieldClickEvent(joinPath(this.path(), item.name), item) : new FieldClickEvent(this.path())
    this.dispatchEvent(event)
    const { pending } = event
    if (pending) {
      this.wait(pending)
    }
  }

  /** Shows that the button is busy until the promise is settled, and an error if it fails. */
  public async wait(work: Promise<unknown>) {
    this.work = work
    let failure: string | undefined
    try {
      await work
    } catch (reason) {
      failure = showFailure(reason)
    }
    if (this.work === work) {
      this.work = undefined
      this.failure = failure
    }
  }

  /** Does what a native submit or reset button would do. */
  protected triggerForm() {
    const form = this.closest("form")
    if (this.definition?.buttonType == "submit") {
      form?.requestSubmit()
    } else if (this.definition?.buttonType == "reset") {
      form?.reset()
    }
  }

  private createConfirmation(): PopupSectionFieldDefinition {
    const { text, icon, iconPosition, tooltip, align, theme, disabled, confirmationMessage } = this.definition!
    return {
      type: "popupSection",
      // Also for fields that look different
      trigger: { type: this.fieldType, text, iconPosition, icon: this.busy ? html`<span class="spinner"></span>` : icon, tooltip, align, theme, disabled: disabled || this.busy, ariaLabel: this.accessibleName },
      fields: [
        { type: "label", default: confirmationMessage || translate("formsey.confirmQuestion") },
        { type: "button", icon: "Checkmark", name: "confirm", tooltip: translate("formsey.confirm") } as ButtonFieldDefinition,
        { type: "button", icon: "Cancel", name: "cancel", tooltip: translate("formsey.cancel") } as ButtonFieldDefinition
      ],
      layout: {
        xs: { formatter: "flex", direction: "horizontal", horizontal: "left", padding: "narrow", elevation: 1, border: "soft", backgroundColor: "1" } as any
      }
    }
  }

  private popupClicked(e: FieldClickEvent) {
    e.stopPropagation()
    if (!e.closeable) {
      // The popup tells that it has been closed
      return
    }
    e.closeable.close(e)
    if (e.detail.name?.split('.').pop() == "confirm") {
      this.send()
      this.triggerForm()
    }
  }
}

getLibrary("native").registerField("button", "formsey-button", "@formsey/fields-native/ButtonField")
