import { ButtonFieldDefinition, createField, customField, FieldClickEvent, getLibrary, LabeledField, PopupSectionFieldDefinition, resolveIcon, translate } from '@formsey/core';
import { html, TemplateResult } from "lit";
import { classMap } from 'lit/directives/class-map.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import './LabelField';
import './PopupSectionField';

/**
 * `<formsey-button>`, field type `button`: A button. Fires a click event with
 * its path and submits or resets the form depending on `buttonType`. With
 * `confirm` the user has to confirm the action in a popup first.
 */
@customField("formsey-button")
export class ButtonField extends LabeledField<ButtonFieldDefinition, void> {
  static group = true

  /** The control. */
  get button(): HTMLElement | null {
    return this.renderRoot.querySelector("button")
  }

  renderField() {
    if (this.definition) {
      if (this.definition.confirm) {
        return createField({ library: this.library, context: this.context, settings: this.settings, definition: this.createConfirmation(), parentPath: this.parentPath, clickHandler: this.popupClicked })
      }
      return this.renderButton()
    }
  }

  /** Renders the button itself. Overridden by other libraries. */
  protected renderButton(): TemplateResult {
    const { text, align, theme, buttonType, autofocus, icon, tooltip } = this.definition!
    const type = buttonType == "submit" || buttonType == "reset" ? buttonType : "button"
    return html`<button class=${classMap({ left: align == "left", primary: theme == "primary" })} type=${type} aria-label=${ifDefined(this.accessibleName)} aria-describedby=${ifDefined(this.describedBy)} @click=${this.clicked} @focus=${this.focused} @blur=${this.blurred} ?disabled=${this.disabled} ?autofocus=${autofocus} title=${ifDefined(tooltip)}>${resolveIcon(icon)}${text ? html`<span>${text}</span>` : undefined}</button>`;
  }

  /** Buttons that only show an icon need a name. */
  protected get accessibleName(): string | undefined {
    const { text, ariaLabel, tooltip, label, icon, name } = this.definition || {}
    return text ? undefined : ariaLabel || tooltip || (typeof label == "string" ? label : undefined) || (typeof icon == "string" ? icon : name)
  }

  /** A native submit or reset button does its work after the event has been handled. */
  protected clicked(e: Event) {
    e.stopPropagation()
    this.dispatchEvent(new FieldClickEvent(this.path()));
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
    const { text, icon, tooltip, align, theme, disabled, confirmationMessage } = this.definition!
    return {
      type: "popupSection",
      trigger: { type: "button", text, icon, tooltip, align, theme, disabled, ariaLabel: this.accessibleName },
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
      this.dispatchEvent(new FieldClickEvent(this.path()));
      this.triggerForm()
    }
  }
}

getLibrary("native").registerField("button", "formsey-button", "@formsey/fields-native/ButtonField")
