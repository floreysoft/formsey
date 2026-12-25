import { DataQuery, DataSource, getDataSource } from '@formsey/core';

/**
 * Loads records page by page from a data source and keeps track of the state.
 * The answer to an older question is ignored. The host is rendered again when
 * the state changes.
 */
export class PageLoader {
  loading = false
  /** The last page could not be loaded. */
  failed = false
  /** There is another page. */
  more = false
  /** The next page is the first one and replaces the records. */
  replacing = false

  /** Number of records received, including duplicates. */
  private received = 0
  private cursor: string | undefined
  private controller: AbortController | undefined

  constructor(private readonly host: { requestUpdate(): void }) { }

  /** Whether another page can be loaded once the end of the records is visible. */
  get ready(): boolean {
    return this.more && !this.loading && !this.failed
  }

  /**
   * Loads the next page or, after `replacing` has been set, the first one.
   *
   * @param add - takes over the records and returns how many of them are new. `start` is the number of records received before
   * @returns true if the page has been added
   */
  async load(source: string | DataSource | undefined, query: Omit<DataQuery, "cursor" | "start" | "signal">, add: (items: any[], start: number) => number): Promise<boolean> {
    this.controller?.abort()
    const controller = this.controller = new AbortController()
    const first = this.replacing
    if (first) {
      this.cursor = undefined
      this.received = 0
    }
    this.loading = true
    this.failed = false
    this.host.requestUpdate()
    try {
      const load = typeof source == "string" ? getDataSource(source) : source
      if (!load) {
        throw new Error(`No data source has been registered for "${source}"`)
      }
      const page = await load({ ...query, cursor: this.cursor, start: this.received, signal: controller.signal })
      if (this.controller !== controller) {
        // Something else has been requested in the meantime
        return false
      }
      const items = page?.items || []
      const cursor = page?.cursor ?? undefined
      const added = add(items, this.received)
      // Sources that do not get any further must not be asked forever
      this.more = (added > 0 || (cursor !== undefined && cursor !== this.cursor)) && (page?.more ?? cursor !== undefined)
      this.cursor = cursor
      this.received += items.length
      this.replacing = false
      this.loading = false
      this.host.requestUpdate()
      return true
    } catch (error) {
      if (this.controller === controller) {
        console.error(error)
        this.loading = false
        this.failed = true
        if (first) {
          add([], 0)
          this.more = false
        }
        this.host.requestUpdate()
      }
      return false
    }
  }

  /** Goes on after records that are known already. `more` tells whether there are others. */
  resume(received: number, cursor: string | undefined, more: boolean) {
    this.reset()
    this.received = received
    this.cursor = cursor
    this.more = more
  }

  /** Cancels what is being loaded. `loading` stays set, so that it can be loaded again. */
  stop() {
    this.controller?.abort()
    this.controller = undefined
  }

  /** Forgets everything, e.g. because the records do not come from a source anymore. */
  reset() {
    this.stop()
    this.loading = this.failed = this.more = this.replacing = false
  }
}
