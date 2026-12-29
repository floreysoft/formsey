import { customField, drawOutline, getLibrary, ImageUploadFieldDefinition, LabeledField, OUTLINES, translate } from '@formsey/core';
import { html } from "lit";
import { property, state } from "lit/decorators.js";
import { classMap } from 'lit/directives/class-map.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { styleMap } from 'lit/directives/style-map.js';
import { read, refuse, send, Upload } from './uploads';

/** The address of an uploaded picture. The key takes the place of `{key}`, or follows the address if there is none. */
function getAddress(key: string, keyUrl: string | undefined): string {
  if (!keyUrl) {
    return key
  }
  // The slashes of a key are part of the path
  const path = key.split("/").map(encodeURIComponent).join("/")
  return keyUrl.includes("{key}") ? keyUrl.split("{key}").join(path) : keyUrl + path
}

/**
 * `<formsey-image-upload>`, field type `imageUpload`: An area to pick, drop or
 * paste a single picture, which is shown there and can be replaced and removed.
 * The value is the address of the picture: a data URL or, if the definition has
 * an `uploadUrl`, the one made of the key returned by the server. The field is
 * invalid as long as a picture is being uploaded.
 */
@customField("formsey-image-upload")
export class ImageUploadField extends LabeledField<ImageUploadFieldDefinition, string> {
  static multiline = true

  @property({ type: String })
  value: string | undefined

  /** A file is dragged over the area. */
  @state()
  private over = false

  /** The address that could not be loaded. */
  @state()
  private failedUrl: string | undefined

  /** The picture on its way into the value, which keeps the previous one until then. */
  @state()
  private upload: Upload | undefined

  /** The last picture picked by the user, so that it does not have to be loaded from the server. */
  private preview: { url: string, address?: string } | undefined

  /** Why a file has been refused. Shown until the next change. */
  private refused: string | undefined

  /** The placeholder is an address, not a text. */
  protected get accessibleName(): string | undefined {
    return this.definition?.label ? undefined : this.definition?.ariaLabel || this.definition?.name || undefined
  }

  /** The address of the current picture. */
  private get address(): string | undefined {
    return typeof this.value == "string" && this.value || undefined
  }

  private get accept(): string[] {
    return this.definition?.accept?.length ? this.definition.accept : ["image/*"]
  }

  protected renderField() {
    if (this.definition) {
      const { fit = "cover", height, placeholder, uploadUrl, width } = this.definition
      const { address, preview, upload } = this
      const url = preview && (upload || preview.address === address) ? preview.url : address
      const classes = { iu: true, filled: !!url, over: this.over, busy: !!upload }
      return html`<div class=${classMap(classes)} style=${styleMap({ width: width || undefined, height: height || "160px" })} @dragover=${this.dragOver} @dragleave=${this.dragLeave} @drop=${this.drop} @paste=${this.paste}>
      ${url ? this.renderPicture(url, fit) : placeholder && this.failedUrl !== placeholder ? html`<img class="default" alt="" draggable="false" src=${placeholder} style=${styleMap({ objectFit: fit })} @error=${() => this.failedUrl = placeholder}>` : undefined}
      ${this.over && url ? html`<div class="target">${drawOutline(OUTLINES.upload)}</div>` : undefined}
      <div class="tools">${url && this.locked ? undefined : this.renderDrop(!!url)}${upload ? this.renderCancel(upload) : url && !this.locked && this.definition.clearable !== false ? this.renderRemove() : undefined}</div>
      ${upload && uploadUrl ? html`<progress max="1" .value=${upload.progress} aria-label=${translate("formsey.upload.progress", { name: upload.file.name })}></progress>` : undefined}</div>`
    }
  }

  private renderPicture(url: string, fit: "cover" | "contain") {
    if (this.failedUrl === url) {
      return html`<div class="broken">${drawOutline(OUTLINES.pictureOff)}<span>${translate("formsey.imageUpload.broken")}</span></div>`
    }
    const { label } = this.definition!
    return html`<img class="picture" draggable="false" src=${url} alt=${typeof label == "string" ? label : this.accessibleName ?? ""} style=${styleMap({ objectFit: fit })} @error=${() => this.failedUrl = url}>`
  }

  /** The input stays the same element, so that it keeps the focus: around it is the whole area or the button to replace the picture. */
  private renderDrop(filled: boolean) {
    const text = translate(filled ? "formsey.imageUpload.replace" : "formsey.imageUpload.prompt")
    const name = this.accessibleName
    return html`<label class="drop" title=${ifDefined(filled ? text : undefined)}><input type="file" id=${this.controlId} aria-label=${ifDefined(name && `${name}: ${text}`)} aria-invalid=${ifDefined(this.ariaInvalidState)} aria-describedby=${ifDefined(this.describedBy)} ?disabled=${this.locked} capture=${ifDefined(this.definition!.capture as any)} accept=${this.accept.join(",")} @input=${(e: Event) => e.stopPropagation()} @change=${this.picked} @focus=${this.focused} @blur=${this.blurred}>${drawOutline(OUTLINES.upload)}<span>${text}</span></label>`
  }

  private renderCancel(upload: Upload) {
    const text = translate("formsey.upload.cancel", { name: upload.file.name })
    return html`<button type="button" class="cancel" title=${text} aria-label=${text} @click=${this.cancelUpload}>${drawOutline(OUTLINES.close)}<span>${translate("formsey.cancel")}</span></button>`
  }

  private renderRemove() {
    const text = translate("formsey.imageUpload.remove")
    return html`<button type="button" class="remove" title=${text} @click=${this.removePicture}>${drawOutline(OUTLINES.trash)}<span>${text}</span></button>`
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    queueMicrotask(() => {
      // Still connected if the field has only been moved, e.g. in a repeating section
      if (!this.isConnected) {
        this.stop()
        this.setPreview(undefined)
      }
    })
  }

  /** The form has been reset or got another value: a picture on its way does not belong to it. */
  public untouch() {
    super.untouch()
    this.stop()
  }

  private setPreview(file: File | undefined) {
    if (this.preview) {
      URL.revokeObjectURL(this.preview.url)
    }
    this.preview = file && { url: URL.createObjectURL(file) }
  }

  private stop() {
    if (this.upload) {
      const { request } = this.upload
      this.upload.cancelled = true
      this.upload = undefined
      this.setPreview(undefined)
      request?.abort()
    }
  }

  private cancelUpload() {
    this.stop()
    this.revalidate()
    this.updateComplete.then(() => this.focusControl())
  }

  private removePicture() {
    this.refused = undefined
    this.setPreview(undefined)
    this.commit(undefined)
    this.updateComplete.then(() => this.focusControl())
  }

  private dragOver(e: DragEvent) {
    e.preventDefault()
    e.stopPropagation()
    this.over = !this.locked
  }

  private dragLeave(e: DragEvent) {
    if (!(<HTMLElement>e.currentTarget).contains(e.relatedTarget as Node)) {
      this.over = false
    }
  }

  private drop(e: DragEvent) {
    e.preventDefault()
    e.stopPropagation()
    this.over = false
    this.addFiles([...e.dataTransfer?.files ?? []])
  }

  private paste(e: ClipboardEvent) {
    const files = [...e.clipboardData?.files ?? []]
    if (files.length > 0) {
      e.preventDefault()
      e.stopPropagation()
      this.addFiles(files)
    }
  }

  private picked(e: Event) {
    e.stopPropagation()
    const input = e.currentTarget as HTMLInputElement
    const files = [...input.files || []]
    // Allows to pick the same file again after it has been removed
    input.value = ""
    this.addFiles(files)
  }

  /** Reads or uploads the first file that is accepted. It takes the place of the current picture. */
  async addFiles(files: File[]) {
    if (this.locked || files.length == 0) {
      return
    }
    const { maxSize, uploadUrl, keyUrl } = this.definition!
    const refused: string[] = []
    const [file, ...others] = files.filter(file => {
      const reason = refuse(file, this.accept, maxSize)
      if (reason) {
        refused.push(reason)
      }
      return !reason
    })
    if (others.length > 0) {
      refused.push(translate("formsey.upload.tooMany", { limit: 1 }))
    }
    if (!file) {
      return this.reportRefused(refused)
    }
    this.stop()
    this.setPreview(file)
    const upload: Upload = this.upload = { file, progress: 0, cancelled: false }
    const address = await (uploadUrl ? send(upload, uploadUrl, () => this.requestUpdate()).then(key => getAddress(key, keyUrl)) : read(file)).catch(() => undefined)
    if (upload.cancelled) {
      return
    }
    this.upload = undefined
    if (address) {
      this.preview!.address = address
      this.commit(address)
    } else {
      this.setPreview(undefined)
      refused.push(translate(uploadUrl ? "formsey.upload.notUploaded" : "formsey.upload.failed", { name: file.name }))
    }
    await this.reportRefused(refused)
  }

  /** Tells the user which files have not been taken. */
  private async reportRefused(refused: string[]) {
    // Taking a file checks a field with an error again, which would remove the message
    await this.updateComplete
    this.refused = refused.join("\n") || undefined
    if (this.refused) {
      this.reportValidity()
    }
  }

  validate(report: boolean) {
    if (this.refused) {
      // The refused files are not part of the value: tell the user once, but do not block the form
      const message = this.refused
      this.refused = undefined
      this.fail(message, { customError: true })
      return false
    }
    if (this.upload) {
      this.fail(translate("formsey.upload.uploading"), { customError: true })
      return false
    }
    return super.validate(report)
  }
}

getLibrary("native").registerField("imageUpload", "formsey-image-upload", "@formsey/fields-native/ImageUploadField")
