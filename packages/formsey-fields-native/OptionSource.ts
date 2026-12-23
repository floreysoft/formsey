import { DataSource, Option, translate } from '@formsey/core';
import { html, ReactiveController, ReactiveControllerHost, TemplateResult } from "lit";
import { optionLabel, optionMatches, optionValue } from './helpers';
import { PageLoader } from './PageLoader';

/** Options loaded at once. */
const PAGE_LENGTH = 100
/** How long to wait for the next key before the source is asked. */
const SEARCH_DELAY = 300

/** The part of the definition that describes where the options come from. */
interface Options {
  options?: Option[]
  source?: string | DataSource
  parameters?: { [key: string]: any }
}

/**
 * The options of a field: those of the definition, followed by those of its
 * data source. They are searched here if the source has returned all of them,
 * otherwise by the source.
 */
export class OptionSource implements ReactiveController {
  private definition: Options = {}
  private origin: { source: string | DataSource | undefined, parameters: string } | undefined

  private readonly pages: PageLoader
  private loaded: Option[] = []
  /** The text the loaded options have been searched for. Undefined as long as nothing has been requested. */
  private search: string | undefined
  /** The text the user looks for. */
  private text = ""
  /** The options without a search have been loaded. They come first, short lists do not have to be searched by the source. */
  private started = false
  /** The source has returned all options it has. */
  private complete = false
  /** Number of options without a search. */
  private count = 0
  private timer: ReturnType<typeof setTimeout> | undefined

  private readonly names: PageLoader
  private known = new Map<string, Option>()
  /** The values the source has been asked for. */
  private requested = new Set<string>()

  private readonly observer = new IntersectionObserver(entries => {
    if (entries[entries.length - 1].isIntersecting && this.pages.ready) {
      this.load()
    }
  })

  constructor(private readonly host: ReactiveControllerHost & { isConnected: boolean }) {
    this.pages = new PageLoader(host)
    this.names = new PageLoader(host)
    host.addController(this)
  }

  /** The options are being loaded for another text, those that are visible do not fit. */
  get searching(): boolean {
    return this.timer !== undefined || (this.pages.loading && this.pages.replacing)
  }

  get loading(): boolean {
    return this.timer !== undefined || this.pages.loading
  }

  get failed(): boolean {
    return this.pages.failed
  }

  /** The labels of stored values are being loaded. */
  get loadingNames(): boolean {
    return this.names.loading
  }

  /**
   * Takes over the definition.
   * @returns true if the options are others than before, so that the value does not fit anymore
   */
  update(definition: Options): boolean {
    this.definition = definition
    const origin = { source: definition.source, parameters: JSON.stringify(definition.parameters ?? {}) }
    const previous = this.origin
    if (previous && previous.source === origin.source && previous.parameters === origin.parameters) {
      return false
    }
    this.origin = origin
    this.reset()
    return !!previous && !!(previous.source || origin.source)
  }

  /** Forgets everything that has been loaded. */
  reset() {
    this.cancelTimer()
    this.pages.reset()
    this.names.reset()
    this.loaded = []
    this.search = undefined
    this.started = false
    this.complete = false
    this.count = 0
    this.known.clear()
    this.requested.clear()
    this.host.requestUpdate()
  }

  /** Makes sure that the options for a text are available. Waits for the next key after the first request. */
  request(text = "") {
    const typed = this.text !== text
    this.text = text
    if (!this.definition.source || !this.host.isConnected || this.complete) {
      return
    }
    const search = this.started ? text : ""
    if (this.search === search && !(typed && this.failed)) {
      return
    }
    const first = this.search === undefined
    this.search = search
    this.pages.stop()
    this.cancelTimer()
    this.pages.replacing = true
    if (first) {
      this.load()
    } else {
      this.timer = setTimeout(() => {
        this.timer = undefined
        this.load()
      }, SEARCH_DELAY)
    }
  }

  /** Tries it again after an error. */
  readonly retry = (e?: Event) => {
    e?.stopPropagation()
    if (this.loaded.length == 0) {
      this.pages.replacing = true
    }
    this.load()
  }

  private async load() {
    const { source, parameters } = this.definition
    const search = this.search || undefined
    const first = this.pages.replacing
    const added = await this.pages.load(source, { search, parameters, length: PAGE_LENGTH }, (items: Option[]) => {
      const values = new Set(first ? [] : this.loaded.map(optionValue))
      const added = items.filter(item => !values.has(optionValue(item)))
      this.loaded = first ? items : [...this.loaded, ...added]
      return added.length
    })
    if (added) {
      this.loaded.forEach(option => this.known.set(optionValue(option), option))
      if (!search) {
        this.count = this.loaded.length
        this.complete = !this.pages.more
        this.started = true
        this.request(this.text)
      }
      this.host.requestUpdate()
    }
  }

  /** Asks the source for the labels of values that have been stored before. */
  requestNames(values: string[]) {
    const { source, parameters } = this.definition
    const missing = values.filter(value => !this.find(value))
    if (!source || !this.host.isConnected || missing.every(value => this.requested.has(value))) {
      return
    }
    missing.forEach(value => this.requested.add(value))
    this.names.replacing = true
    this.names.load(source, { keys: missing, parameters, length: missing.length }, (items: Option[]) => {
      items.forEach(item => this.known.set(optionValue(item), item))
      return items.length
    })
  }

  /** Takes over an option that has been loaded by another field. */
  add(option: Option) {
    this.known.set(optionValue(option), option)
  }

  /** The option with a value, as far as it is known. */
  find(value: string | undefined | null): Option | undefined {
    return value === undefined || value === null ? undefined : this.definition.options?.find(option => optionValue(option) === value) ?? this.known.get(value)
  }

  findLabel(label: string): Option | undefined {
    return [...this.definition.options || [], ...this.loaded].find(option => optionLabel(option) === label)
  }

  /** The options that match a text. */
  matching(text: string | undefined, max?: number): Option[] {
    const { options = [], source } = this.definition
    const matches = options.filter(option => optionMatches(option, text))
    if (source) {
      // A source may search in more than the label
      matches.push(...this.complete || (this.search ?? "") !== (text ?? "") ? this.loaded.filter(option => optionMatches(option, text)) : this.loaded)
    }
    return matches.slice(0, max || undefined)
  }

  /** Whether there are enough options for a search box. Without all options it is the only way to find some of them. */
  searchable(threshold: number | undefined): boolean {
    const { options = [], source } = this.definition
    return (threshold !== undefined && options.length + this.count > threshold) || (!!source && this.count > 0 && !this.complete)
  }

  /** Loads more options as soon as the last one is visible. */
  observe(last: Element | undefined | null) {
    this.observer.disconnect()
    if (last && this.pages.ready) {
      this.observer.observe(last)
    }
  }

  hostConnected() {
    if (this.names.loading) {
      // Has been interrupted when the field was removed
      this.requested.clear()
    }
    if (this.pages.loading || this.pages.replacing) {
      this.load()
    }
    this.host.requestUpdate()
  }

  hostDisconnected() {
    this.cancelTimer()
    this.pages.stop()
    this.names.stop()
    this.observer.disconnect()
  }

  private cancelTimer() {
    clearTimeout(this.timer)
    this.timer = undefined
  }

  /** Shows that the options are being loaded or could not be loaded. */
  render(): TemplateResult | undefined {
    return this.failed ? html`<div class="failure" role="alert">${translate("formsey.records.failed")}<button type="button" @click=${this.retry}>${translate("formsey.records.retry")}</button></div>` :
      this.loading ? html`<div class="state" role="status"><span class="spinner"></span>${translate("formsey.records.loading")}</div>` : undefined
  }
}
