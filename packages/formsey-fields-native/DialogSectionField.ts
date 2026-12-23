import { ButtonFieldDefinition, clone, containsPath, createField, customField, DialogSectionFieldDefinition, Field, FieldChangeEvent, FieldClickEvent, FormDefinition, getLibrary, InvalidErrors, joinPath, LabeledField, LayoutController } from '@formsey/core';
import { html } from "lit";
import { state } from "lit/decorators.js";
import { ifDefined } from 'lit/directives/if-defined.js';
import './ButtonField';
import type { ButtonField } from './ButtonField';
import { boxStyles, transition } from './helpers';
import { Waiting } from './Waiting';

/**
 * `<formsey-dialog-section>`, field type `dialogSection`: A trigger button
 * that opens a nested form in a modal dialog.
 *
 * A click on one of the actions validates the nested form, dispatches a click
 * event with the value and closes the dialog. Enter stands for the primary
 * action. The action `cancel` and Escape restore the previous value. Actions
 * with `closes: false` only dispatch their event.
 *
 * If a listener of the event needs time, see `FieldClickEvent.waitUntil`, the
 * dialog stays open until it is done and shows an error if it fails. Meanwhile
 * the user can still cancel.
 */
@customField("formsey-dialog-section")
export class DialogSectionField extends LabeledField<DialogSectionFieldDefinition, { [key: string]: any }> {
  static container = true
  static group = true

  /** Whether the dialog is open. */
  @state()
  visible = false

  /** Position after the user has moved the dialog. */
  @state()
  private position: { left: number, top: number } | undefined

  /** Distance between the pointer and the corner of the dialog while dragging. */
  private offset: { x: number, y: number } | undefined
  private cancelValue: { [key: string]: any } | undefined
  private layoutController: LayoutController | undefined
  private readonly waiting = new Waiting(this)

  private get dialog(): HTMLDialogElement | null {
    return this.renderRoot.querySelector<HTMLDialogElement>("#" + this.elementId + "-dialog")
  }

  /** The nested form, which is only rendered while the dialog is open. */
  private get form(): Field<any, any> | undefined {
    return this.nestedFields().find(field => field.parentElement?.classList.contains("form"))
  }

  protected willUpdate() {
    this.errors = this.errors || new InvalidErrors()
  }

  renderField() {
    if (this.definition) {
      const { trigger, header, label, ariaLabel, width, height, fields, layout, actions, disabled } = this.definition
      const { inner, outer, background } = boxStyles(this.layoutController)
      const headerId = this.elementId + "-header"
      const place = this.position ? `position:fixed;left:${this.position.left}px;top:${this.position.top}px` : ""
      const name = typeof label == "string" ? label : ariaLabel || trigger?.tooltip || (typeof trigger?.text == "string" ? trigger.text : undefined) || this.definition.name
      return html`${trigger ? createField({ library: this.library, context: this.context, settings: this.settings, definition: { ...trigger, type: trigger.type || "button", disabled: trigger.disabled || disabled } as ButtonFieldDefinition, parentPath: this.path(), errors: this.errors, clickHandler: this.triggered, invalidHandler: this.invalid }) : undefined}
    ${this.visible ? html`<dialog class="dialogWrapper" id="${this.elementId}-dialog" aria-labelledby=${ifDefined(header ? headerId : undefined)} aria-label=${ifDefined(header ? undefined : name)} aria-busy=${ifDefined(this.waiting.active || undefined)} @cancel=${this.escaped} @close=${this.closed} @keydown=${this.keyDown}>
      <div class="dialog" style="${place};width:${width || "auto"};${height ? `height:${height};` : ""}${outer};${background}">
        ${header ? html`<header id=${headerId} @pointerdown=${this.startDrag} @pointermove=${this.drag} @pointerup=${this.endDrag} @pointercancel=${this.endDrag}>${header}</header>` : undefined}
        <div class="form" style=${inner} ?inert=${this.waiting.active}>${createField({ library: this.library, context: this.context, settings: this.settings, definition: { type: "form", fields, deferLayout: true, layout } as FormDefinition, value: this.value, parentPath: this.path(), errors: this.errors, changeHandler: this.nestedChanged, inputHandler: this.nestedChanged, clickHandler: this.clicked, invalidHandler: this.invalid })}</div>
        ${this.waiting.renderFailure()}
        ${actions?.length ? html`<footer>${actions.map(action => createField({ library: this.library, context: this.context, settings: this.settings, definition: { ...action, type: "button", buttonType: "button", disabled: action.disabled || this.blocks(action.name) } as ButtonFieldDefinition, parentPath: this.path(), clickHandler: this.actionClicked }))}</footer>` : undefined}
      </div>
    </dialog>` : undefined}`
    }
  }

  updated() {
    const dialog = this.visible ? this.dialog : undefined
    if (dialog && !dialog.open) {
      dialog.showModal()
      const box = dialog.querySelector<HTMLElement>(".dialog")!
      transition(box, [{ opacity: 0, transform: "translateY(12px) scale(0.98)" }, { opacity: 1, transform: "none" }])
      this.layoutController = new LayoutController(this, box)
      this.addController(this.layoutController)
      this.requestUpdate()
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    this.hide()
  }

  /** A field in the closed dialog can be reached by opening the dialog. */
  public findField(path: string): Field<any, any> | undefined {
    return super.findField(path) || (!this.visible && this.definition?.name && containsPath(this.path(), path) ? this : undefined)
  }

  /** Opens the dialog or, if it is open already, focuses one of its fields. */
  public focusField(path: string = this.path()): boolean {
    if (this.visible) {
      return !!this.form?.focusField(path)
    }
    this.open(path === this.path() ? undefined : path)
    return true
  }

  /** Opens the dialog and focuses the field with the given path, by default the first one. */
  public async open(path?: string) {
    if (this.visible) {
      return
    }
    this.cancelValue = clone(this.value)
    this.visible = true
    await this.updateComplete
    this.form?.focusField(path || joinPath(this.path(), this.definition?.focus))
  }

  /** Closes the dialog and keeps the entered values. */
  public async close(e?: Event) {
    e?.preventDefault()
    e?.stopPropagation()
    this.hide()
    await this.updateComplete;
  }

  private hide() {
    if (this.visible) {
      this.waiting.stop()
      // Gives the focus back to the trigger
      this.dialog?.close()
      this.visible = false
      this.position = undefined
      this.offset = undefined
      this.layoutController?.hostDisconnected()
      if (this.layoutController) {
        this.removeController(this.layoutController)
        this.layoutController = undefined
      }
    }
  }

  private triggered(e: FieldClickEvent) {
    e.stopPropagation()
    this.open()
  }

  private actionClicked(e: FieldClickEvent) {
    e.stopPropagation()
    this.perform(e.detail.name?.split(".").pop(), e)
  }

  /** While the dialog is waiting only its button and those to cancel can be used. */
  private blocks(action: string | undefined): boolean {
    return this.waiting.active && action != "cancel" && joinPath(this.path(), action) !== this.waiting.action
  }

  private perform(action: string | undefined, e: FieldClickEvent) {
    const name = joinPath(this.path(), action)
    if (action == "cancel") {
      this.cancel()
      return
    }
    if (this.waiting.active) {
      return
    }
    this.waiting.clear()
    const closes = this.definition?.actions?.find(({ name }) => name === action)?.closes !== false
    if (!closes || !this.form || this.form.reportValidity()) {
      this.waiting.dispatch(new FieldClickEvent(name, this.value), e, () => closes && this.hide(), () => this.focusFirstError())
    } else {
      this.focusFirstError()
    }
  }

  private focusFirstError() {
    const invalid = [...this.errors!.keys()].find(path => this.form?.findField(path)?.valid === false)
    if (invalid) {
      this.form!.focusField(invalid)
    }
  }

  /** Restores the value from before the dialog was opened and closes it. */
  private cancel() {
    this.waiting.abort()
    this.dropErrors(this.path())
    const changed = JSON.stringify(this.value) !== JSON.stringify(this.cancelValue)
    this.value = this.cancelValue
    if (changed && this.definition?.name) {
      this.dispatchEvent(new FieldChangeEvent(this.path(), this.value))
    } else if (changed) {
      // The values belong to the enclosing form
      this.definition?.fields.filter(field => field.name).forEach(field => this.dispatchEvent(new FieldChangeEvent(joinPath(this.path(), field.name), this.value?.[field.name!])))
    }
    this.dispatchEvent(new FieldClickEvent(joinPath(this.path(), "cancel"), this.value))
    this.hide()
  }

  private escaped(e: Event) {
    // File inputs fire cancel events as well
    if (e.target === e.currentTarget) {
      e.preventDefault()
      this.cancel()
    }
  }

  /** The browser may close the dialog without asking. The event comes later, the dialog may have been opened again. */
  private closed(e: Event) {
    if (e.target === this.dialog && this.visible) {
      this.cancel()
    }
  }

  private keyDown(e: KeyboardEvent) {
    const target = e.composedPath()[0]
    if (e.key == "Enter" && !e.defaultPrevented && !e.isComposing && target instanceof HTMLInputElement && target.type != "file") {
      // Must not submit the enclosing form
      e.preventDefault()
      e.stopPropagation()
      const primaryAction = this.definition?.actions?.find(action => action.name && action.theme == "primary")
      if (primaryAction) {
        // Like a click, so that the button asks for confirmation and shows that it is busy
        const path = joinPath(this.path(), primaryAction.name)
        const field = this.nestedFields().find(field => field.parentElement?.localName == "footer" && field.path() === path)
        ;(field as ButtonField | undefined)?.button?.click()
      }
    }
  }

  private startDrag(e: PointerEvent) {
    const header = e.currentTarget as HTMLElement
    const rect = header.parentElement!.getBoundingClientRect()
    this.offset = { x: e.clientX - rect.left, y: e.clientY - rect.top }
    header.setPointerCapture(e.pointerId)
  }

  private drag(e: PointerEvent) {
    if (this.offset) {
      this.position = { left: e.clientX - this.offset.x, top: Math.max(0, e.clientY - this.offset.y) }
    }
  }

  private endDrag() {
    this.offset = undefined
  }
}

getLibrary("native").registerField("dialogSection", "formsey-dialog-section", "@formsey/fields-native/DialogSectionField", {
  nestedFields: (definition: FormDefinition) => definition.fields
})
