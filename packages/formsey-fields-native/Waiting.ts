import { Field, FieldClickEvent, showFailure } from '@formsey/core';
import { html, ReactiveControllerHost, TemplateResult } from "lit";

/**
 * Makes a field with nested forms wait for the listeners of a click, see
 * `FieldClickEvent.waitUntil`. Meanwhile nothing can be entered. If they
 * fail, the entries are still there, the reason is shown and the focus is back
 * where it was.
 */
export class Waiting {
  /** Why the last action has failed, as far as it does not concern a single field. */
  failure: string | undefined

  private event: FieldClickEvent | undefined
  /** The last action has marked fields as invalid. */
  private marked = false

  constructor(private readonly host: Field<any, any> & ReactiveControllerHost) { }

  /** Whether the field is waiting at the moment. */
  get active(): boolean {
    return !!this.event
  }

  /** Path of the click the field is waiting for. */
  get action(): string | undefined {
    return this.event?.detail.name
  }

  /** Removes the errors of the last attempt, so that the user can try the same again. */
  clear() {
    this.failure = undefined
    if (this.marked) {
      this.marked = false
      this.host.clearCustomValidity()
    }
    this.host.requestUpdate()
  }

  /**
   * Dispatches a click and does the rest as soon as its listeners are done.
   *
   * @param origin - the click on the button, which shows that it is busy
   * @param failed - shows the fields with errors
   */
  dispatch(event: FieldClickEvent, origin: FieldClickEvent, done: () => void, failed: () => void) {
    this.host.dispatchEvent(event)
    const { pending } = event
    if (pending) {
      origin.waitUntil(this.wait(event, pending, done, failed))
    } else {
      done()
    }
  }

  private async wait(event: FieldClickEvent, pending: Promise<unknown>, done: () => void, failed: () => void) {
    const root = this.host.getRootNode() as Document | ShadowRoot
    const focused = root.activeElement as HTMLElement | null
    this.event = event
    this.host.requestUpdate()
    try {
      await pending
    } catch (reason) {
      if (this.event !== event) {
        return
      }
      this.event = undefined
      this.marked = reason instanceof Map
      this.failure = showFailure(reason, this.host)
      this.host.requestUpdate()
      await this.host.updateComplete
      if (!root.activeElement || root.activeElement === focused) {
        focused?.focus()
      }
      if (this.marked) {
        failed()
      }
      return
    }
    if (this.event === event) {
      this.event = undefined
      this.host.requestUpdate()
      done()
    }
  }

  /** The user does not want to wait any longer. */
  abort() {
    this.event?.abort()
    this.stop()
  }

  /** Ignores what happens from now on. */
  stop() {
    this.event = undefined
    this.failure = undefined
    this.host.requestUpdate()
  }

  renderFailure(): TemplateResult | undefined {
    return this.failure ? html`<div class="failure" role="alert">${this.failure}</div>` : undefined
  }
}
