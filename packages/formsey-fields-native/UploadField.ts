import { customField, getLibrary, LabeledField, translate, UploadFieldDefinition } from '@formsey/core';
import { html } from "lit";
import { property } from "lit/decorators.js";
import { ifDefined } from 'lit/directives/if-defined.js';

/**
 * A picked file. `data` is the content as data URL. Files that have been sent to
 * the `uploadUrl` of the definition have the `key` returned by the server instead.
 */
export interface FileObject {
  name: string
  type: string
  size: number
  data?: string
  key?: string
}

/** A file on its way to the server. It becomes part of the value when it has arrived. */
interface Upload {
  file: File
  /** 0 to 1 */
  progress: number
  cancelled: boolean
  request?: XMLHttpRequest
}

export const ICON_FILE = html`<svg viewBox="0 0 32 32"><path d="M28.681 7.159c-0.694-0.947-1.662-2.053-2.724-3.116s-2.169-2.030-3.116-2.724c-1.612-1.182-2.393-1.319-2.841-1.319h-15.5c-1.378 0-2.5 1.121-2.5 2.5v27c0 1.378 1.122 2.5 2.5 2.5h23c1.378 0 2.5-1.122 2.5-2.5v-19.5c0-0.448-0.137-1.23-1.319-2.841zM24.543 5.457c0.959 0.959 1.712 1.825 2.268 2.543h-4.811v-4.811c0.718 0.556 1.584 1.309 2.543 2.268zM28 29.5c0 0.271-0.229 0.5-0.5 0.5h-23c-0.271 0-0.5-0.229-0.5-0.5v-27c0-0.271 0.229-0.5 0.5-0.5 0 0 15.499-0 15.5 0v7c0 0.552 0.448 1 1 1h7v19.5z"></path></svg>`
export const ICON_UPLOAD = html`<svg viewBox="0 0 24 24"><path d="M8 12h4v-6h3l-5-5-5 5h3v6zM19.338 13.532c-0.21-0.224-1.611-1.723-2.011-2.114-0.265-0.259-0.644-0.418-1.042-0.418h-1.757l3.064 2.994h-3.544c-0.102 0-0.194 0.052-0.24 0.133l-0.816 1.873h-5.984l-0.816-1.873c-0.046-0.081-0.139-0.133-0.24-0.133h-3.544l3.063-2.994h-1.756c-0.397 0-0.776 0.159-1.042 0.418-0.4 0.392-1.801 1.891-2.011 2.114-0.489 0.521-0.758 0.936-0.63 1.449l0.561 3.074c0.128 0.514 0.691 0.936 1.252 0.936h16.312c0.561 0 1.124-0.422 1.252-0.936l0.561-3.074c0.126-0.513-0.142-0.928-0.632-1.449z"></path></svg>`
export const ICON_REMOVE = html`<svg viewBox="0 0 32 32"><path d="M20 4v-4h-8v4h-8v4h24v-4zM24 10v16h-4v-16h-2v16h-4v-16h-2v16h-4v-16h-2v17c0 2 1 3 3 3h14c2 0 3-1 3-3v-17h-2z"></path></svg>`

/** `2048` becomes `2.0 KB`. */
function formatSize(size: number): string {
  const units = ["B", "KB", "MB", "GB", "TB"]
  let unit = 0
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024
    unit++
  }
  return `${unit == 0 ? size : size.toFixed(1)} ${units[unit]}`
}

/** Same rules as the `accept` attribute, which browsers do not apply to dropped files. */
function isAccepted(file: File, accept: string[] | undefined): boolean {
  return !accept?.length || accept.map(type => type.trim().toLowerCase()).some(type => {
    if (type.startsWith(".")) {
      return file.name.toLowerCase().endsWith(type)
    }
    return type.endsWith("/*") ? file.type.toLowerCase().startsWith(type.slice(0, -1)) : file.type.toLowerCase() == type
  })
}

function read(file: File): Promise<FileObject> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve({ data: reader.result as string, name: file.name, type: file.type, size: file.size })
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

/** Sends a file and returns the key of the stored file. Not `fetch`, which does not report the progress. */
function send(upload: Upload, url: string, progress: () => void): Promise<string> {
  return new Promise((resolve, reject) => {
    const request = upload.request = new XMLHttpRequest()
    const failed = () => reject(new Error(`Upload failed with status ${request.status}`))
    request.upload.onprogress = e => {
      if (e.lengthComputable && e.total > 0) {
        upload.progress = e.loaded / e.total
        progress()
      }
    }
    request.onload = () => {
      const key = request.responseText.trim()
      // Markup is a login or error page, not a key
      if (request.status >= 200 && request.status < 300 && key && !key.startsWith("<")) {
        resolve(key)
      } else {
        failed()
      }
    }
    request.onerror = request.onabort = failed
    const body = new FormData()
    body.append("file", upload.file)
    request.open("POST", url)
    request.send(body)
  })
}

/**
 * `<formsey-upload>`, field type `upload`: Picks files via file dialog or drag
 * and drop. The value contains the files as data URLs, or the keys returned by
 * the server if the definition has an `uploadUrl`. The field is invalid as long
 * as files are being uploaded.
 */
@customField("formsey-upload")
export class UploadField extends LabeledField<UploadFieldDefinition, FileObject[]> {
  @property({ type: Object })
  value: FileObject[] | undefined

  /** Why files have been refused. Shown until the next change. */
  private refused: string | undefined

  private uploads: Upload[] = []

  /** Previews of the images uploaded by this field, by key: their content is not part of the value. */
  private previews = new Map<string, string>()

  private get files(): FileObject[] {
    return Array.isArray(this.value) ? this.value : []
  }

  protected renderField() {
    if (this.definition) {
      const { multiple, capture, accept } = this.definition
      return html`<div class="input">${!multiple && this.files.length + this.uploads.length > 0 ? undefined : html`<label class="drop" @dragover=${this.dragOver} @dragleave=${this.dragLeave} @drop=${this.drop}><input type="file" id=${this.controlId} aria-invalid=${ifDefined(this.ariaInvalidState)} aria-describedby=${ifDefined(this.describedBy)} ?disabled=${this.disabled} ?multiple=${multiple} capture=${ifDefined(capture as any)} accept=${ifDefined(accept?.join(","))} @change=${this.picked} @focus=${this.focused} @blur=${this.blurred}><div class="prompt"><span>${translate(multiple ? "formsey.upload.promptMultiple" : "formsey.upload.prompt")}</span>${ICON_UPLOAD}</div></label>`}
    ${this.files.length + this.uploads.length > 0 ? html`<div class="files">${this.files.map((file, index) => html`${this.renderPreview(file)}<div class="filename" title=${file.name}>${file.name}</div><div>${formatSize(file.size)}</div><button type="button" class="remove" ?disabled=${this.disabled} title=${translate("formsey.upload.remove", { name: file.name })} aria-label=${translate("formsey.upload.remove", { name: file.name })} @click=${() => this.removeFile(index)}>${ICON_REMOVE}</button>`)}${this.uploads.map(upload => this.renderUpload(upload))}
    </div>` : undefined}</div>`
    }
  }

  private renderPreview(file: FileObject) {
    const src = file.type?.startsWith("image/") ? file.data || this.previews.get(file.key!) : undefined
    return src ? html`<img class="preview" alt="" src=${src}>` : ICON_FILE
  }

  private renderUpload(upload: Upload) {
    const name = upload.file.name
    return html`${ICON_FILE}<div class="filename" title=${name}>${name}</div><div><progress max="1" .value=${upload.progress} aria-label=${translate("formsey.upload.progress", { name })}></progress></div><button type="button" class="remove" title=${translate("formsey.upload.cancel", { name })} aria-label=${translate("formsey.upload.cancel", { name })} @click=${() => this.cancelUpload(upload)}>${ICON_REMOVE}</button>`
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    queueMicrotask(() => {
      // Still connected if the field has only been moved, e.g. in a repeating section
      if (!this.isConnected) {
        this.uploads.forEach(upload => this.stop(upload))
        this.previews.forEach(url => URL.revokeObjectURL(url))
        this.previews.clear()
      }
    })
  }

  /** The form has been reset or got another value: files on their way do not belong to it. */
  public untouch() {
    super.untouch()
    this.uploads.forEach(upload => this.stop(upload))
  }

  private stop(upload: Upload) {
    upload.cancelled = true
    this.uploads = this.uploads.filter(other => other !== upload)
    upload.request?.abort()
    this.requestUpdate()
  }

  private cancelUpload(upload: Upload) {
    this.stop(upload)
    this.revalidate()
    this.updateComplete.then(() => this.focusControl())
  }

  private dragOver(e: DragEvent) {
    e.preventDefault()
    e.stopPropagation()
    if (!this.disabled) {
      (<HTMLElement>e.currentTarget).classList.add("over")
    }
  }

  private dragLeave(e: DragEvent) {
    const label = e.currentTarget as HTMLElement
    if (!label.contains(e.relatedTarget as Node)) {
      label.classList.remove("over")
    }
  }

  private drop(e: DragEvent) {
    e.preventDefault()
    e.stopPropagation();
    (<HTMLElement>e.currentTarget).classList.remove("over")
    if (!this.disabled && e.dataTransfer) {
      this.addFiles([...e.dataTransfer.files])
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

  private removeFile(index: number) {
    this.refused = undefined
    const preview = this.previews.get(this.files[index].key!)
    if (preview) {
      URL.revokeObjectURL(preview)
      this.previews.delete(this.files[index].key!)
    }
    this.commit(this.files.filter((file, i) => i != index))
    this.updateComplete.then(() => this.focusControl())
  }

  /** Reads or uploads the files that are accepted and adds them to the value. */
  async addFiles(files: File[]) {
    const { accept, multiple, maxSize, maxFiles, uploadUrl } = this.definition!
    const refused: string[] = []
    let accepted = files.filter(file => {
      if (!isAccepted(file, accept)) {
        refused.push(translate("formsey.upload.wrongType", { name: file.name }))
        return false
      }
      if (maxSize && file.size > maxSize) {
        refused.push(translate("formsey.upload.tooLarge", { name: file.name, limit: formatSize(maxSize) }))
        return false
      }
      return true
    })
    const limit = Math.max(0, (multiple ? maxFiles ?? Infinity : 1) - this.files.length - this.uploads.length)
    if (accepted.length > limit) {
      accepted = accepted.slice(0, limit)
      refused.push(translate("formsey.upload.tooMany", { limit: multiple ? maxFiles! : 1 }))
    }
    if (uploadUrl) {
      return this.uploadFiles(accepted, uploadUrl, refused)
    }
    const results = await Promise.allSettled(accepted.map(read))
    const added: FileObject[] = []
    results.forEach((result, i) => {
      if (result.status == "fulfilled") {
        added.push(result.value)
      } else {
        refused.push(translate("formsey.upload.failed", { name: accepted[i].name }))
      }
    })
    if (added.length > 0) {
      this.commit([...this.files, ...added])
    }
    await this.reportRefused(refused)
  }

  /** Sends the files to the server one after the other. Each one is added to the value when it has arrived. */
  private async uploadFiles(files: File[], url: string, refused: string[]) {
    const uploads = files.map((file): Upload => ({ file, progress: 0, cancelled: false }))
    this.uploads = [...this.uploads, ...uploads]
    this.requestUpdate()
    // Do not wait for the uploads to tell the user about files that are not sent at all
    await this.reportRefused(refused)
    for (const upload of uploads) {
      if (upload.cancelled) {
        continue
      }
      const { name, type, size } = upload.file
      const key = await send(upload, url, () => this.requestUpdate()).catch(() => undefined)
      if (upload.cancelled) {
        continue
      }
      this.uploads = this.uploads.filter(other => other !== upload)
      this.requestUpdate()
      if (key) {
        if (type.startsWith("image/")) {
          this.previews.set(key, URL.createObjectURL(upload.file))
        }
        this.commit([...this.files, { name, type, size, key }])
      } else {
        refused.push(translate("formsey.upload.notUploaded", { name }))
      }
    }
    if (this.isConnected) {
      await this.reportRefused(refused)
    }
  }

  /** Tells the user which files have not been added. */
  private async reportRefused(refused: string[]) {
    // Adding a file checks a field with an error again, which would remove the message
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
    if (this.uploads.length > 0) {
      this.fail(translate("formsey.upload.uploading"), { customError: true })
      return false
    }
    return super.validate(report)
  }
}

getLibrary("native").registerField("upload", "formsey-upload", "@formsey/fields-native/UploadField")
