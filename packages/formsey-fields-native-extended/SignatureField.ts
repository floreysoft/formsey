import { customField, drawOutline, getLibrary, LabeledField, OUTLINES, SignatureFieldDefinition, translate } from '@formsey/core';
import { html, PropertyValues, TemplateResult } from "lit";
import { property } from "lit/decorators.js";
import { ifDefined } from 'lit/directives/if-defined.js';
import { styleMap } from 'lit/directives/style-map.js';
import SignaturePad from 'signature_pad';

/**
 * `<formsey-signature>`, field type `signature`: A sheet of paper to draw a signature on,
 * in the middle of the field. The value is a PNG data URL or undefined if there is no
 * signature. It only contains what has been drawn, not the paper and its line.
 *
 * @cssprop --formsey-signature-pen-color
 */
@customField("formsey-signature")
export class SignatureField extends LabeledField<SignatureFieldDefinition, string> {
  static group = true
  static multiline = true

  @property({ type: String })
  value: string | undefined

  private pad: SignaturePad | undefined
  /** The value currently visible on the canvas. */
  private drawn: string | undefined
  private resizeObserver = new ResizeObserver(() => this.layout())

  /** The canvas the user draws on. */
  get canvas(): HTMLCanvasElement | null {
    return this.renderRoot?.querySelector("canvas") ?? null
  }

  protected renderField(): TemplateResult {
    const { width, height } = this.definition || {}
    // There is no height a percentage could refer to
    const size = { width: width || "480px", height: !height || /%\s*$/.test(height) ? "160px" : height }
    return html`<div class="input"><div class="paper" style=${styleMap(size)}><canvas tabindex=${this.disabled ? -1 : 0} role="img" aria-label=${this.canvasLabel} aria-describedby=${ifDefined(this.describedBy)} @focus=${this.focused} @blur=${this.blurred}></canvas>${this.locked || !this.value ? undefined : html`<button type="button" class="clear" title=${translate("formsey.signature.clear")} aria-label=${translate("formsey.signature.clear")} @click=${this.clear}>${drawOutline(OUTLINES.trash)}</button>`}</div></div>`
  }

  private get canvasLabel(): string {
    const label = this.definition?.label
    return [typeof label === "string" ? label : this.accessibleName, translate("formsey.signature.canvas")].filter(Boolean).join(": ")
  }

  connectedCallback() {
    super.connectedCallback()
    if (this.hasUpdated) {
      this.attach()
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    this.resizeObserver.disconnect()
    this.pad?.off()
    this.pad = undefined
  }

  protected updated(changedProperties: PropertyValues) {
    super.updated(changedProperties)
    if (!this.pad) {
      this.attach()
      return
    }
    this.updatePad()
    if (this.value !== this.drawn) {
      this.draw()
    }
  }

  private attach() {
    const canvas = this.canvas
    if (canvas && this.isConnected) {
      this.pad = new SignaturePad(canvas)
      this.pad.addEventListener("endStroke", this.strokeEnded)
      this.updatePad()
      this.resizeObserver.observe(canvas)
      this.layout()
    }
  }

  private updatePad() {
    if (this.pad) {
      this.pad.penColor = getComputedStyle(this).getPropertyValue('--formsey-signature-pen-color').trim() || "black"
      // The pad adds its listeners again on every call
      this.pad.off()
      if (!this.locked) {
        this.pad.on()
      }
    }
  }

  /** Adapts the resolution of the canvas to its size. This erases the canvas, so the value is drawn again. */
  private layout() {
    const canvas = this.canvas
    if (canvas && this.pad && canvas.offsetWidth > 0) {
      const ratio = Math.max(window.devicePixelRatio || 1, 1)
      const width = Math.round(canvas.offsetWidth * ratio)
      const height = Math.round(canvas.offsetHeight * ratio)
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
        canvas.getContext("2d")!.scale(ratio, ratio)
        this.draw()
      }
    }
  }

  /** Draws the value in its original proportions in the middle of the paper. */
  private async draw() {
    const value = this.value
    const pad = this.pad
    this.drawn = value
    pad?.clear()
    // Anything but a data URL would make the canvas unreadable
    if (!pad || !value?.startsWith("data:image/")) {
      return
    }
    const image = new Image()
    try {
      // Unlike decode() this does not wait for the page to become visible
      await new Promise((resolve, reject) => {
        image.onload = resolve
        image.onerror = reject
        image.src = value
      })
    } catch {
      console.error("The value of the signature field is not a valid image")
      return
    }
    const canvas = this.canvas
    if (canvas && this.pad === pad && this.value === value && image.naturalWidth && image.naturalHeight) {
      const scale = Math.min(canvas.offsetWidth / image.naturalWidth, canvas.offsetHeight / image.naturalHeight)
      const width = image.naturalWidth * scale
      const height = image.naturalHeight * scale
      pad.clear()
      canvas.getContext("2d")!.drawImage(image, (canvas.offsetWidth - width) / 2, (canvas.offsetHeight - height) / 2, width, height)
    }
  }

  protected focusControl(): boolean {
    this.canvas?.focus()
    return !!this.canvas && !this.disabled
  }

  protected clear(e: Event) {
    e.stopPropagation()
    this.pad?.clear()
    this.drawn = undefined
    this.commit(undefined)
    // The button disappears
    this.canvas?.focus()
  }

  private strokeEnded = () => {
    this.drawn = this.pad?.toDataURL()
    this.commit(this.drawn)
  }
}

getLibrary("native").registerField("signature", "formsey-signature", "@formsey/fields-native-extended/SignatureField")
