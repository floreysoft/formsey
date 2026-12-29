import { ButtonFieldDefinition, Closeable, createField, customField, FieldClickEvent, FormDefinition, getLibrary, joinPath, LabeledField, LayoutController, PopupSectionFieldDefinition, translate } from '@formsey/core';
import { html, PropertyValues } from "lit";
import { property } from "lit/decorators.js";
import { ifDefined } from 'lit/directives/if-defined.js';
import './ButtonField';
import { boxStyles } from './helpers';
import { PopupController } from './Popup';

/**
 * `<formsey-popup-section>`, field type `popupSection`: A trigger button that
 * opens a nested form in a popup next to it.
 */
@customField("formsey-popup-section")
export class PopupSectionField extends LabeledField<PopupSectionFieldDefinition, { [key: string]: any }> implements Closeable {
  static container = true
  static group = true

  /** Whether the popup is open. */
  @property({ type: Boolean })
  visible: boolean = false

  /** Whether something has been entered in the popup, for styles that tell so while it is closed. */
  @property({ type: Boolean, reflect: true })
  filled: boolean = false

  private layoutController: LayoutController | undefined

  constructor() {
    super()
    new PopupController(this, {
      isOpen: () => this.visible,
      popup: () => this.popup,
      anchor: () => this.trigger,
      close: restoreFocus => this.hide(restoreFocus),
      matchWidth: () => !!this.definition?.dropdown,
      maxHeight: () => this.definition?.maxHeight,
      clickedOutside: () => this.keepFocus()
    })
  }

  private get popup(): HTMLElement | null {
    return this.renderRoot.querySelector<HTMLElement>("#" + this.elementId + "-popup")
  }

  /** The trigger is the first nested field. */
  private get trigger() {
    return this.nestedFields()[0]
  }

  // A click on something in the popup that cannot have the focus gives it to the popup. Otherwise something around the
  // field could get it, which would close the popup.
  renderField() {
    if (this.definition) {
      const { label, ariaLabel, width, fields, layout, disabled, dropdown } = this.definition
      const trigger = { type: "button", ...this.definition.trigger || { text: translate("formsey.open") } } as ButtonFieldDefinition
      if (dropdown) {
        trigger.expanded = this.visible
        trigger.ariaLabel ||= [typeof label == "string" ? label : ariaLabel, trigger.text].filter(text => text && typeof text == "string").join(": ")
      }
      const { inner, outer, background } = boxStyles(this.layoutController)
      const name = typeof label == "string" ? label : ariaLabel || trigger.tooltip || (typeof trigger.text == "string" ? trigger.text : trigger.ariaLabel) || translate("formsey.open")
      return html`${createField({ library: this.library, context: this.context, settings: this.settings, definition: disabled ? { ...trigger, disabled } as ButtonFieldDefinition : trigger, parentPath: this.path(), errors: this.errors, clickHandler: this.toggle, invalidHandler: this.invalid })}
    ${this.visible ? html`<div class=${dropdown ? "popup dropdown" : "popup"} id="${this.elementId}-popup" tabindex="-1" role="dialog" aria-label=${ifDefined(name)} popover="manual" style="width:${width || (dropdown ? "0" : "max-content")};${outer};${inner};${background}">${createField({ library: this.library, context: this.context, settings: this.settings, definition: { type: "form", deferLayout: true, fields, layout } as FormDefinition, value: this.value, parentPath: this.path(), errors: this.errors, changeHandler: this.nestedChanged, inputHandler: this.nestedChanged, clickHandler: this.clicked, invalidHandler: this.invalid })}</div>` : undefined}`
    }
  }

  protected willUpdate(changed: PropertyValues) {
    super.willUpdate(changed)
    this.filled = Object.values(this.value || {}).some(value => value !== undefined && value !== null && value !== "")
  }

  updated() {
    if (this.visible && !this.layoutController && this.popup) {
      this.layoutController = new LayoutController(this, this.popup)
      this.addController(this.layoutController)
      this.requestUpdate()
    } else if (!this.visible && this.layoutController) {
      this.layoutController.hostDisconnected()
      this.removeController(this.layoutController)
      this.layoutController = undefined
    }
  }

  /** Opens the popup and moves the focus into it. */
  public async open() {
    this.visible = true
    // The layout is part of a second update
    while (!await this.updateComplete) { }
    const form = this.nestedFields()[1]
    form?.focusField(joinPath(this.path(), this.definition?.focus))
  }

  /** Closes the popup, e.g. in reaction to a click on a button in it. */
  public close(e?: Event) {
    e?.preventDefault()
    e?.stopPropagation()
    this.hide(true)
  }

  private hide(restoreFocus: boolean) {
    if (!this.visible) {
      return
    }
    this.visible = false
    if (restoreFocus) {
      this.trigger?.focusField()
    }
    this.dispatchEvent(new FieldClickEvent(this.path(), "closed"));
  }

  /** Like a `select`, the trigger gets the focus back after a click on something that cannot have it. */
  private keepFocus() {
    if (this.definition?.dropdown) {
      setTimeout(() => {
        if (document.activeElement === document.body && !this.visible) {
          this.trigger?.focusField()
        }
      })
    }
  }

  private toggle(e: FieldClickEvent) {
    e.stopPropagation()
    this.visible ? this.hide(true) : this.open()
  }

  protected clicked(e: FieldClickEvent) {
    if (e instanceof CustomEvent) {
      e.stopPropagation()
      this.dispatchEvent(new FieldClickEvent(e.detail?.name, e.detail?.value, e.bubbles, this, e))
    }
  }
}

getLibrary("native").registerField("popupSection", "formsey-popup-section", "@formsey/fields-native/PopupSectionField", {
  nestedFields: (definition: FormDefinition) => definition.fields
})
