import type { ReactiveController } from "lit";

/** The end counts as visible if not more than these pixels of it are missing. */
const TOLERANCE = 8

/**
 * Keeps the end of a scrolled box visible while its content grows, e.g. for a
 * log, until the user scrolls up, even if only a bit. An empty box shows its end,
 * so it starts there.
 */
export class EndFollower implements ReactiveController {
  private following: boolean | undefined
  private box: HTMLElement | undefined
  private content: Element | undefined
  /** Where the box was scrolled to, and its size. */
  private last = { top: 0, height: 0, room: 0 }
  /** Cells may be rendered after their row. The box may get another height or may have been hidden. */
  private readonly observer = new ResizeObserver(() => {
    if (this.box?.clientHeight) {
      this.following ||= this.atEnd
      this.scroll()
    }
  })

  /**
   * @param findBox - finds the element that is scrolled. The first element in it is the content
   * @param enabled - whether to follow the end
   */
  constructor(private readonly host: { hasUpdated: boolean }, private readonly findBox: () => HTMLElement | null, private readonly enabled: () => boolean) { }

  hostConnected() {
    if (this.host.hasUpdated) {
      this.hostUpdated()
    }
  }

  hostDisconnected() {
    this.observer.disconnect()
    this.box?.removeEventListener("scroll", this.scrolled)
    this.box = this.content = undefined
  }

  /** The user may have scrolled up just before a row is added. The event comes later. */
  hostUpdate() {
    if (this.box?.clientHeight) {
      this.scrolled()
    }
  }

  hostUpdated() {
    if (!this.enabled()) {
      this.hostDisconnected()
      this.following = false
      return
    }
    this.following ??= true
    const box = this.findBox(), content = box?.firstElementChild
    if (box && content && (box !== this.box || content !== this.content)) {
      this.hostDisconnected()
      this.box = box
      this.content = content
      box.addEventListener("scroll", this.scrolled, { passive: true })
      this.observer.observe(box)
      this.observer.observe(content)
    }
    this.scroll()
  }

  private get atEnd(): boolean {
    const { scrollHeight, scrollTop, clientHeight } = this.box!
    return scrollHeight - scrollTop - clientHeight <= TOLERANCE
  }

  private readonly scrolled = () => {
    const { scrollTop, scrollHeight, clientHeight } = this.box!, { top, height, room } = this.last
    if (scrollTop > top) {
      this.following ||= this.atEnd
    } else if (top - scrollTop < 0.5) {
      // Not moved. A part of a pixel is either rounded or the beginning of more
      return
    } else {
      // If nothing else has changed, it was the user. Each new row would pull back who scrolls slowly
      this.following = (height != scrollHeight || room != clientHeight) && this.atEnd
    }
    this.remember()
  }

  private scroll() {
    if (this.following && this.box) {
      this.box.scrollTop = this.box.scrollHeight
      this.remember()
    }
  }

  private remember() {
    const { scrollTop, scrollHeight, clientHeight } = this.box!
    // Some browsers scroll further than the end and then back
    this.last = { top: Math.min(scrollTop, scrollHeight - clientHeight), height: scrollHeight, room: clientHeight }
  }
}
