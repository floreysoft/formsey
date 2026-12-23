import type { Field } from './Field'
import { InvalidError, InvalidErrors } from './InvalidEvent'
import { translate } from './Registry'

/**
 * Shows why something has failed that a click has started, see
 * `FieldClickEvent.waitUntil`. `InvalidErrors` are shown at the fields of
 * `container`.
 *
 * @returns the text for everything that does not belong to one of these fields, undefined if there is nothing to tell
 */
export function showFailure(reason: unknown, container?: Field<any, any>): string | undefined {
  if (reason instanceof Map) {
    const texts: string[] = [], errors = new InvalidErrors()
    for (const [path, error] of reason as InvalidErrors) {
      const field = container?.findField(path)
      field && field !== container ? errors.set(path, error) : texts.push(error.validityMessage)
    }
    if (errors.size > 0) {
      container!.setCustomValidity(errors)
    }
    return texts.join("\n") || undefined
  }
  if (typeof reason == "string" && reason) {
    return reason
  }
  if ((reason as InvalidError | undefined)?.validityMessage) {
    return (reason as InvalidError).validityMessage
  }
  if ((reason as Error | undefined)?.name == "AbortError") {
    return undefined
  }
  // Nothing the user could understand
  console.error(reason)
  return translate("formsey.failed")
}
