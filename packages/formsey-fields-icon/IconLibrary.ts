import type { IconDrawing } from '@formsey/core';

/** An icon the user can pick. */
export interface Icon extends IconDrawing {
  group: string
  /** The parts of the name. */
  words: string[]
  tags: string[]
}

const RECENT = "formsey.recentIcons"

/** The icons of Tabler. They are loaded when the first popup opens. */
export class IconLibrary {
  /** Loads the text with all icons. */
  static load: () => Promise<string> = async () => (await import('./tabler.js')).default

  private static library: Promise<IconLibrary> | undefined

  /** The library, which is only loaded once unless that fails. */
  static get(): Promise<IconLibrary> {
    return this.library ??= this.load().then(text => new IconLibrary(text)).catch(e => {
      this.library = undefined
      throw e
    })
  }

  readonly groups: string[] = []
  readonly icons: Icon[] = []
  private readonly names = new Map<string, Icon>()

  constructor(text: string) {
    let group = ""
    for (const line of text.split("\n")) {
      if (line.startsWith("#")) {
        this.groups.push(group = line.substring(1))
      } else if (line) {
        const [name, tags, path] = line.split("|")
        const icon = { name, path, group, words: name.split("-"), tags: tags ? tags.split(",") : [] }
        this.icons.push(icon)
        this.names.set(name, icon)
      }
    }
  }

  get(name: string): Icon | undefined {
    return this.names.get(name)
  }

  /**
   * The icons for which every entered word is the beginning of a word of the name, of a tag
   * or of the name of the group. The best matches come first.
   */
  search(query: string, groupName: (group: string) => string): Icon[] {
    const terms = normalize(query).split(/[\s-]+/).filter(Boolean)
    const joined = terms.join("-")
    const groups = new Map(this.groups.map(group => [group, normalize(groupName(group)).split(/[\s,]+/)]))
    const found: { icon: Icon, rank: number }[] = []
    for (const icon of this.icons) {
      let rank = icon.name == joined ? -1 : 0
      for (const term of terms) {
        const starts = (word: string) => word.startsWith(term)
        const own = icon.words[0] == term ? 0 : icon.words.includes(term) ? 1 : icon.words.some(starts) ? 2 :
          icon.tags.includes(term) ? 3 : icon.tags.some(tag => tag.split(/[\s-]+/).some(starts)) ? 4 : groups.get(icon.group)!.some(starts) ? 5 : undefined
        if (own === undefined) {
          rank = NaN
          break
        }
        rank += own
      }
      if (!Number.isNaN(rank)) {
        found.push({ icon, rank })
      }
    }
    return found.sort((a, b) => a.rank - b.rank || a.icon.words.length - b.icon.words.length).map(({ icon }) => icon)
  }

  /** The icons the user has picked before, the last one first. */
  recent(): Icon[] {
    try {
      const names = JSON.parse(localStorage.getItem(RECENT) || "[]")
      return Array.isArray(names) ? names.flatMap(name => this.get(name) || []) : []
    } catch {
      return []
    }
  }

  /** Remembers a picked icon in this browser. */
  remember(icon: Icon, max: number) {
    try {
      localStorage.setItem(RECENT, JSON.stringify([icon, ...this.recent().filter(other => other !== icon)].slice(0, max).map(({ name }) => name)))
    } catch {
      // The browser does not allow to store anything
    }
  }
}

/** Lower case without accents, so that "Menu" finds "Menü". */
function normalize(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim()
}
