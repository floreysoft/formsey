/**
 * Events dispatched by fields.
 *
 * Formsey deliberately reuses the names of the native DOM events ("change",
 * "input", "click", "focus", "blur"). Fields stop the native event and dispatch
 * one of these instead, so listeners always receive a `detail` with the path of
 * the field (`name`) and its current `value`.
 */
import { Closeable } from './Closeable'

/** Generic "action" event, bubbles through shadow roots. `detail` is `{ action, name, value }`. */
export class FieldActionEvent<T> extends CustomEvent<any> {
  constructor(action: string, name: string | undefined, value?: any) {
      super("action", { bubbles: true, composed: true, detail: { action, name, value } });
  }
}

/** A field lost focus. `detail.name` is the path of the field. */
export class FieldBlurEvent extends CustomEvent<any> {
  constructor(name: string | undefined) {
      super("blur", { bubbles : true, composed: true, detail : { name } });
  }
}

/**
 * The value of a field has been committed.
 *
 * `detail.name` is the path of the field that changed. For events re-dispatched
 * by a form, `detail.value` is the value of that form, not of the leaf field.
 * Does not bubble unless `bubbles` is set, each parent field handles and
 * re-dispatches it explicitly.
 */
export class FieldChangeEvent<T> extends CustomEvent<{ name: string, value: T }> {
  constructor(name: string, value: T, bubbles?: boolean) {
      super('change', { bubbles, composed: bubbles, detail: { name, value } });
  }
}

/** What the listeners of a click are doing. Shared by all events that stand for the same click. */
interface ClickTask {
  work: Promise<unknown>[]
  controller: AbortController
  /** Listeners can only add work while the event is dispatched. */
  closed: boolean
}

/**
 * A button (or another clickable field) has been activated.
 * `closeable` is set when the click came from inside a popup or dialog.
 *
 * A listener that needs time, e.g. for a request, hands over its promise with
 * {@link FieldClickEvent.waitUntil}. Fields that pass on the click of another
 * one create the event with this one as `origin`.
 */
export class FieldClickEvent extends CustomEvent<{ name?: string, value: any, closeable? : Closeable}> {
  closeable?: Closeable;
  private readonly task: ClickTask

  constructor(name: string | undefined, value?: any, bubbles?: boolean, closeable?: Closeable, origin?: FieldClickEvent) {
      super("click", { bubbles, composed: bubbles, detail: { name, value } });
      this.closeable = closeable
      this.task = origin?.task ?? { work: [], controller: new AbortController(), closed: false }
  }

  /**
   * Shows that something is happening until the promise is settled. A dialog
   * stays open and closes afterwards, a wizard goes on afterwards.
   *
   * If the promise is rejected the user can try again and sees why: reject it
   * with a text or an `InvalidError`, or with `InvalidErrors` for single fields.
   * Everything else is a technical error, which is logged and shown as a general message.
   */
  public waitUntil(work: Promise<unknown>) {
    if (this.task.closed) {
      throw new Error("waitUntil has to be called by the listener itself, not later")
    }
    this.task.work.push(work)
  }

  /** Aborted if the user does not want to wait any longer, e.g. for `fetch`. */
  public get signal(): AbortSignal {
    return this.task.controller.signal
  }

  /** For the field that has dispatched the event: what it has to wait for, undefined if there is nothing. */
  public get pending(): Promise<unknown> | undefined {
    this.task.closed = true
    return this.task.work.length > 0 ? Promise.all(this.task.work) : undefined
  }

  /** Tells the listeners that the user does not wait any longer. */
  public abort() {
    this.task.controller.abort()
  }
}

/**
 * What a {@link FieldDragEvent} tells: the path of the field, the dragged item, the position in the window, and whether
 * the user begins, moves, drops the item or changes the mind.
 */
export interface DragDetail<T = any> {
  name: string
  value: T
  phase: "start" | "move" | "drop" | "cancel"
  x: number
  y: number
}

/** The user drags an item out of a field, e.g. a `tree`. The application decides where it can be dropped. */
export class FieldDragEvent<T = any> extends CustomEvent<DragDetail<T>> {
  constructor(detail: DragDetail<T>) {
      super("drag", { bubbles: true, composed: true, detail });
  }
}

/** A field received focus. `detail.name` is the path of the field. */
export class FieldFocusEvent extends CustomEvent<{ name?: string}> {
  constructor(name: string | undefined) {
      super("focus", { bubbles : true, composed: true, detail : { name } });
  }
}

/** Like {@link FieldChangeEvent}, but fired on every keystroke while the user is editing. */
export class FieldInputEvent<T> extends CustomEvent<{ name: string, value: T }> {
  constructor(name: string, value: T, bubbles?: boolean) {
      super('input', { bubbles, composed: bubbles, detail: { name, value } });
  }
}