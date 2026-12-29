import { html, PropertyValues, TemplateResult } from "lit";
import { classMap } from 'lit/directives/class-map.js';
import { ref } from 'lit/directives/ref.js';
import { placeError } from './ErrorPlacement';
import { Field } from './Field';
import { renderHelpText } from './HelpText';
import type { FieldDefinition, InputFieldDefinition } from './FieldDefinitions';
import { getUniqueElementId, translate } from './Registry';

/**
 * Base class for fields with a label, a required marker, help text and
 * validation message. Subclasses only implement {@link LabeledField.renderField}.
 *
 * To make a control accessible give it the id `controlId` and bind
 * `aria-describedby` to `describedBy`, `aria-invalid` to `ariaInvalidState` and
 * `aria-label` to `accessibleName`. Fields without a single control set
 * {@link LabeledField.group} and refer to the label with
 * `aria-labelledby=${this.labelledBy}` instead.
 *
 * `required` is checked here for all fields that are not based on a native
 * input, see {@link LabeledField.isEmpty}.
 *
 * CSS classes used in the markup: `lfw` wrapper, `lfi` invalid, `lfd` disabled, `lfo` read-only, `lfl` label,
 * `lfr` required marker (its text comes from the style sheet), `lfht` help text, `lfet` error text.
 */
export abstract class LabeledField<T extends FieldDefinition, V> extends Field<T, V> {
  /** Set to true in a subclass if the label does not belong to a single control. */
  static group = false
  /** Set to true in a subclass if the control can have several lines. The first one is aligned with the fields next to it. */
  static multiline = false

  /** Unique prefix of all ids used by this field. */
  protected readonly elementId = getUniqueElementId()
  /** Id of the label. */
  protected readonly labelId = `${this.elementId}-label`
  /** Id of the control the label belongs to. */
  protected readonly controlId = `${this.elementId}-control`
  /** Id of the help text. */
  protected readonly footerId = `${this.elementId}-footer`
  /** Id of the validation message. */
  protected readonly errorId = `${this.elementId}-error`

  /** Id of the label, undefined if there is none. */
  protected get labelledBy(): string | undefined {
    return this.definition?.label ? this.labelId : undefined
  }

  /** Name for assistive technology if there is no visible label. */
  protected get accessibleName(): string | undefined {
    return this.definition?.label ? undefined : this.definition?.ariaLabel || (<any>this.definition)?.placeholder || this.definition?.name || undefined
  }

  /** Ids of the validation message and the help text, undefined if there is none. */
  protected get describedBy(): string | undefined {
    return [this.error?.validityMessage && this.errorId, this.definition?.helpText && this.footerId].filter(Boolean).join(" ") || undefined
  }

  protected get ariaInvalidState(): "true" | undefined {
    return this.error ? "true" : undefined
  }

  protected get required(): boolean {
    return !!(<InputFieldDefinition>this.definition)?.required
  }

  protected get disabled(): boolean {
    return !!(<InputFieldDefinition>this.definition)?.disabled
  }

  /** True if the user must not change the value. For controls without a native readonly state. */
  protected get locked(): boolean {
    return this.disabled || !!(<InputFieldDefinition>this.definition)?.readonly
  }

  /**
   * The input, by which the field is aligned with the fields next to it, see `RowAlignment`. By default it is what
   * `renderField` returns. Undefined if there is none, e.g. for containers, whose fields are aligned on their own.
   */
  public get alignmentElement(): Element | undefined {
    const { container } = this.constructor as typeof LabeledField
    const control = container ? undefined : [...this.renderRoot?.querySelector(":scope>.lfw")?.children ?? []].find(child => !child.matches(".lfl, .lfet, .lfht, style, link"))
    // The first of several options counts, without the description below its label
    const option = control?.matches(".choices:not(.horizontal)") ? control.firstElementChild : undefined
    return option?.querySelector(".rl:has(>.od)>:first-child, .lfw:has(>.lfht)>:not(.lfl, .lfet, .lfht)") || option || control
  }

  protected willUpdate(changedProperties: PropertyValues) {
    super.willUpdate(changedProperties)
    const previous = changedProperties.get("definition") as InputFieldDefinition | undefined
    if (previous?.required && !this.required && this.error?.validityState?.valueMissing) {
      // A rule does not demand a value anymore
      this.revalidate()
    }
  }

  protected render(): TemplateResult | undefined {
    return html`<div class="${classMap({ lfw: true, lfi: !!this.error, lfd: this.disabled, lfo: this.locked && !this.disabled })}">${this.renderHeader()}${this.renderFooter()}</div>`
  }

  /** Renders the actual control. */
  protected abstract renderField(): TemplateResult | undefined

  /** Renders the label followed by the control. */
  protected renderHeader(): TemplateResult | undefined {
    if (!this.definition?.label) {
      return this.renderField()
    }
    const label = html`${this.definition.label}${this.required ? html`<span class="lfr" aria-hidden="true"></span>` : undefined}`
    return (this.constructor as typeof LabeledField).group ?
      html`<div class="lfl" id=${this.labelId}>${label}</div>${this.renderField()}` :
      html`<label class="lfl" id=${this.labelId} for=${this.controlId}>${label}</label>${this.renderField()}`
  }

  /** Renders the validation message if the field is invalid, and the help text: it may tell how to correct the error. */
  protected renderFooter(): TemplateResult | undefined {
    const message = this.error?.validityMessage
    const { helpText } = this.definition || {}
    return message || helpText ? html`${message ? html`<div class="lfet" id=${this.errorId} role="alert" ${ref(placeError)}><div>${message}</div></div>` : undefined}${helpText ? html`<div class="lfht" id=${this.footerId}><div>${renderHelpText(this.definition!)}</div></div>` : undefined}` : undefined
  }

  /** Whether the value counts as missing for `required`. */
  protected isEmpty(): boolean {
    const value = this.value as any
    return value === undefined || value === null || value === "" || (Array.isArray(value) && value.length == 0)
  }

  /** Message shown if a required field is empty. */
  protected get requiredMessage(): string {
    return translate("formsey.required")
  }

  public validate(report: boolean, path?: string): boolean {
    let valid = true
    if (this.required && !this.disabled && this.isEmpty()) {
      this.fail(this.requiredMessage, { valueMissing: true })
      valid = false
    }
    return super.validate(report, path) && valid
  }
}
