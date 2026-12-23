import { customField, getIcon, getLibrary, LabeledField, registerIcon, TimerFieldDefinition, TimerValue, translate } from '@formsey/core';
import { html, PropertyValues } from "lit";
import { ifDefined } from 'lit/directives/if-defined.js';
import { live } from 'lit/directives/live.js';
import { formatDuration, parseDuration } from './helpers';

export const ICON_START = html`<fs-icon><svg viewBox="0 0 32 32"><path d="M6 4l20 12-20 12z"></path></svg></fs-icon>`
export const ICON_PAUSE = html`<fs-icon><svg viewBox="0 0 32 32"><path d="M4 4h10v24h-10zM18 4h10v24h-10z"></path></svg></fs-icon>`
registerIcon("Play", ICON_START)
registerIcon("Pause", ICON_PAUSE)

const toSeconds = (duration: string | undefined) => parseDuration(duration).reduce<number>((sum, part) => sum * 60 + (part ?? 0), 0)
const toDuration = (seconds: number) => formatDuration([Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60])

/**
 * `<formsey-timer>`, field type `timer`: A stopwatch that can be paused. The
 * value contains the time of the first start and the measured duration. While
 * the timer is running the value is updated with input events.
 */
@customField("formsey-timer")
export class TimerField extends LabeledField<TimerFieldDefinition, TimerValue> {
  /** Seconds measured before the timer has been started the last time. */
  private measured = 0
  /** When the timer has been started the last time, undefined while it is not running. */
  private runningSince: number | undefined
  private interval: ReturnType<typeof setInterval> | undefined
  /** The last value set by the timer or by the user. */
  private emitted: string | undefined
  /** True until the timer had the chance to start automatically. */
  private fresh = true

  /** The measured time in seconds, not rounded. */
  get seconds(): number {
    return this.measured + (this.runningSince === undefined ? 0 : Math.floor((Date.now() - this.runningSince) / 1000))
  }

  get running(): boolean {
    return this.runningSince !== undefined
  }

  protected willUpdate(changedProperties: PropertyValues) {
    super.willUpdate(changedProperties)
    if (changedProperties.has("value") && JSON.stringify(this.value) !== this.emitted) {
      this.halt()
      this.measured = toSeconds(this.value?.duration)
      this.emitted = JSON.stringify(this.value)
      this.fresh = true
    }
    if (this.running && this.locked) {
      this.halt()
    }
  }

  protected updated() {
    if (this.fresh) {
      this.fresh = false
      if (this.definition?.autostart) {
        this.updateComplete.then(() => this.isConnected && this.start())
      }
    }
  }

  connectedCallback() {
    super.connectedCallback()
    if (this.running) {
      this.observe()
    }
  }

  /** The time goes on while the field is not part of the page, e.g. because it is moved. */
  disconnectedCallback() {
    clearInterval(this.interval)
    super.disconnectedCallback()
  }

  renderField() {
    if (this.definition) {
      const { editable, autofocus, readonly, roundBy = 1 } = this.definition
      const action = translate(this.running ? "formsey.timer.pause" : "formsey.timer.start")
      const seconds = this.seconds
      return html`<div class="ti">
        <input id=${this.controlId} class="input" type="text" autocomplete="off" name=${this.path()} ?autofocus=${autofocus} ?readonly=${!editable || readonly || this.running} ?disabled=${this.disabled} aria-label=${ifDefined(this.accessibleName)} aria-invalid=${ifDefined(this.ariaInvalidState)} aria-describedby=${ifDefined(this.describedBy)} .value=${live(toDuration(seconds))} @change=${this.timeEntered} @input=${this.ignored} @focus=${this.focused} @blur=${this.blurred}>
        ${roundBy > 1 ? html`<output for=${this.controlId} aria-live="off" aria-label=${translate("formsey.timer.rounded")}>${toDuration(this.round(seconds))}</output>` : undefined}
        <button type="button" title=${action} aria-label=${action} ?disabled=${this.locked} @click=${this.running ? this.pause : this.start} @focus=${this.focused} @blur=${this.blurred}>${getIcon(this.running ? "Pause" : "Play")}</button>
      </div>`
    }
  }

  /** Starts the timer or continues after a pause. */
  start() {
    if (!this.running && !this.locked) {
      this.runningSince = Date.now()
      this.observe()
      this.publish()
    }
  }

  pause() {
    if (this.running) {
      this.halt()
      this.publish()
    }
  }

  private halt() {
    this.measured = this.seconds
    this.runningSince = undefined
    clearInterval(this.interval)
  }

  /** Updates the display and the value each second. */
  private observe() {
    clearInterval(this.interval)
    let shown = this.seconds
    this.interval = setInterval(() => {
      if (shown != this.seconds) {
        shown = this.seconds
        this.publish(true)
      }
    }, 200)
  }

  /** The user has entered hours and minutes, with or without seconds. Other texts are replaced by the time before. */
  private timeEntered(e: Event) {
    e.stopPropagation()
    const text = (<HTMLInputElement>e.currentTarget).value.trim()
    if (/^\d+(:[0-5]?\d){1,2}$/.test(text)) {
      this.measured = toSeconds(text)
      this.publish()
    } else {
      this.requestUpdate()
    }
  }

  /** The text of the user only counts when it is complete. */
  private ignored(e: Event) {
    e.stopPropagation()
  }

  private round(seconds: number): number {
    const { roundBy = 1, round = "closest" } = this.definition || {}
    const method = round == "up" ? Math.ceil : round == "down" ? Math.floor : Math.round
    return roundBy > 1 ? method(seconds / roundBy) * roundBy : seconds
  }

  private publish(running = false) {
    const value = { start: this.value?.start || new Date().toISOString(), duration: toDuration(this.round(this.seconds)) }
    const text = JSON.stringify(value)
    // The rounded time does not change every second, but the one shown does
    if (!running || text !== this.emitted) {
      this.emitted = text
      running ? this.edit(value) : this.commit(value)
    }
    this.requestUpdate()
  }
}

getLibrary("native").registerField("timer", "formsey-timer", "@formsey/fields-native/TimerField")
