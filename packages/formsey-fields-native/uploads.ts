import { translate } from '@formsey/core';

/** What the fields that take files have in common: checking, reading and sending them. */

/** A file on its way to the server. It becomes part of the value when it has arrived. */
export interface Upload {
  file: File
  /** 0 to 1 */
  progress: number
  cancelled: boolean
  request?: XMLHttpRequest
}

/** `2048` becomes `2.0 KB`. */
export function formatSize(size: number): string {
  const units = ["B", "KB", "MB", "GB", "TB"]
  let unit = 0
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024
    unit++
  }
  return `${unit == 0 ? size : size.toFixed(1)} ${units[unit]}`
}

/** Same rules as the `accept` attribute, which browsers do not apply to dropped files. */
export function isAccepted(file: File, accept: string[] | undefined): boolean {
  return !accept?.length || accept.map(type => type.trim().toLowerCase()).some(type => {
    if (type.startsWith(".")) {
      return file.name.toLowerCase().endsWith(type)
    }
    return type.endsWith("/*") ? file.type.toLowerCase().startsWith(type.slice(0, -1)) : file.type.toLowerCase() == type
  })
}

/** Tells the user why a file is refused, undefined if it is not. */
export function refuse(file: File, accept: string[] | undefined, maxSize: number | undefined): string | undefined {
  if (!isAccepted(file, accept)) {
    return translate("formsey.upload.wrongType", { name: file.name })
  }
  return maxSize && file.size > maxSize ? translate("formsey.upload.tooLarge", { name: file.name, limit: formatSize(maxSize) }) : undefined
}

/** The content of a file as data URL. */
export function read(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

/** Sends a file and returns the key of the stored file. Not `fetch`, which does not report the progress. */
export function send(upload: Upload, url: string, progress: () => void): Promise<string> {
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
