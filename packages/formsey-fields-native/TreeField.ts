import { createField, customField, DataSource, DragDetail, FieldClickEvent, FieldDragEvent, getLibrary, joinPath, LabeledField, resolveIcon, translate, TreeFieldDefinition, TreeItem } from '@formsey/core';
import { html, PropertyValues, TemplateResult } from "lit";
import { state } from "lit/decorators.js";
import { classMap } from 'lit/directives/class-map.js';
import { guard } from 'lit/directives/guard.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { repeat } from 'lit/directives/repeat.js';
import './ButtonField';
import { followPointer, keepStill } from './Dragging';
import { appear, colorStyle, cssSize } from './helpers';
import { PageLoader } from './PageLoader';
import { rowButtons } from './records';
import { ICON_EXPAND } from './SelectField';

interface Node {
  /** The ids of the node and those above it: the same item may appear in several places. */
  path: string
  item: TreeItem
  level: number
  parent?: Node
  open: boolean
  /** Undefined until they have been loaded. */
  children?: Node[]
  loader: PageLoader
}

/** A visible line of the tree: a node or the state of the children of a node. */
type Line = { node: Node, state?: "loading" | "failed", position: number }

/**
 * `<formsey-tree>`, field type `tree`: Nested items, e.g. folders, of which one
 * can be selected. The value is the id of the selected item.
 *
 * The items are part of the definition, or children are loaded from a data
 * source when their parent is opened, see `registerDataSource`. The source gets
 * the opened item as `parent`.
 *
 * With `selectOnFocus: false` it fires a click event with its path and `accept`
 * if the user chooses an item. With `draggable` it fires a `FieldDragEvent` while
 * an item is dragged.
 */
@customField("formsey-tree")
export class TreeField extends LabeledField<TreeFieldDefinition, string> {
  static group = true
  static multiline = true

  /** The place of the selected item, as it may appear several times. */
  @state()
  private selectedPath: string | undefined

  /** The node that can be reached with the tab key. */
  @state()
  private current: string | undefined

  private root: Node = this.createRoot()
  /** All nodes by their path. */
  private nodes = new Map<string, Node>()
  private lines: Line[] = []
  /** Identifies what the nodes have been loaded for. */
  private request: { source: string | DataSource | undefined, parameters: string } | undefined
  private endObserver: IntersectionObserver | undefined

  /** The selected item, if it has been loaded. */
  public get selectedItem(): TreeItem | undefined {
    return this.selectedNode?.item
  }

  private get selectedNode(): Node | undefined {
    if (this.value === undefined || this.value === null) {
      return undefined
    }
    const node = this.nodes.get(this.selectedPath ?? "")
    return node && idOf(node.item) === this.value ? node : this.lines.find(line => !line.state && idOf(line.node.item) === this.value)?.node
  }

  private get lineElements(): HTMLElement[] {
    return [...this.renderRoot.querySelectorAll<HTMLElement>(".nodes>[data-path]")]
  }

  connectedCallback() {
    super.connectedCallback()
    this.endObserver = new IntersectionObserver(entries => entries.filter(entry => entry.isIntersecting).forEach(entry => {
      const path = (<HTMLElement>entry.target).dataset.parent!
      const node = path ? this.nodes.get(path) : this.root
      if (node?.loader.ready) {
        this.load(node)
      }
      // The second margin is for trees that scroll in a box of their own
    }), { rootMargin: "200px", scrollMargin: "200px" } as IntersectionObserverInit)
    if (this.hasUpdated) {
      // Has been interrupted when the field was removed
      [this.root, ...this.nodes.values()].filter(node => node.loader.loading).forEach(node => this.load(node))
      this.observe()
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    this.endObserver?.disconnect();
    [this.root, ...this.nodes.values()].forEach(node => node.loader.stop())
  }

  protected willUpdate(changedProperties: PropertyValues) {
    super.willUpdate(changedProperties)
    if (!this.definition) {
      return
    }
    const { source, items, parameters } = this.definition
    const request = { source, parameters: JSON.stringify(parameters ?? {}) }
    const previous = this.request
    if (!previous || previous.source !== request.source || previous.parameters !== request.parameters) {
      this.request = request;
      [this.root, ...this.nodes.values()].forEach(node => node.loader.stop())
      this.root = this.createRoot()
      this.nodes.clear()
      if (previous && this.value !== undefined && !changedProperties.has("value")) {
        // The user must not go on with an item that does not exist anymore
        this.updateComplete.then(() => this.commit(undefined))
      }
    }
    if (items && (changedProperties.has("definition") || !this.root.children)) {
      this.root.children = this.createNodes(items, this.root)
    }
    this.lines = []
    this.collect(this.root)
    if (!previous && items) {
      this.updateComplete.then(() => this.preselect())
    }
  }

  renderField(): TemplateResult | undefined {
    if (!this.definition) {
      return
    }
    const { height, emptyText, draggable } = this.definition
    const { loading, failed } = this.root.loader
    const nodes = this.lines.filter(line => !line.state || line.state == "failed")
    const selected = this.selectedNode
    const current = [this.current, selected?.path].find(path => path !== undefined && nodes.some(line => keyOf(line) === path)) ?? (nodes[0] && keyOf(nodes[0]))
    const empty = !this.root.children?.length
    return html`<div class=${classMap({ tree: true, scroll: !!height })} style=${ifDefined(height ? `height:${cssSize(height)}` : undefined)}>
        ${empty ? undefined : html`<div class="nodes" role="tree" aria-labelledby=${ifDefined(this.labelledBy)} aria-label=${ifDefined(this.accessibleName)} aria-describedby=${ifDefined(this.describedBy)} aria-required=${ifDefined(this.required || undefined)} @keydown=${this.keyDown} @pointerdown=${draggable ? this.pressed : undefined} @touchmove=${draggable ? keepStill : undefined}>
          ${repeat(this.lines, keyOf, line => {
            const { node } = line, key = keyOf(line), isSelected = !line.state && node === selected, isCurrent = key === current
            return guard([node.item, this.definition, node.open, this.isParent(node), line.position, node.parent?.children?.length, isSelected, isCurrent], () => line.state ? this.renderState(line, isCurrent) : this.renderNode(line, isSelected, isCurrent))
          })}
        </div>`}
        <div class="state" role="status">${!empty ? undefined : loading ? html`<span class="spinner"></span>${translate("formsey.records.loading")}` : failed ? undefined : emptyText || translate("formsey.records.empty")}</div>
        ${empty && failed ? html`<div class="failure" role="alert">${translate("formsey.records.failed")}<button type="button" @click=${(e: Event) => { e.stopPropagation(); this.retry(this.root) }}>${translate("formsey.records.retry")}</button></div>` : undefined}
      </div>`
  }

  private renderNode({ node, position }: Line, selected: boolean, current: boolean): TemplateResult {
    const { item, level, open, path, parent } = node
    const isParent = this.isParent(node)
    const icon = resolveIcon(item.icon)
    return html`<div class=${classMap({ node: true, selected, selectable: item.selectable !== false })} role="treeitem" data-path=${path} tabindex=${current ? "0" : "-1"} style="--formsey-level:${level}" aria-level=${level + 1} aria-setsize=${parent!.loader.more ? -1 : parent!.children!.length} aria-posinset=${position + 1} aria-expanded=${ifDefined(isParent ? (open ? "true" : "false") : undefined)} aria-selected=${ifDefined(item.selectable !== false ? (selected ? "true" : "false") : undefined)} aria-disabled=${ifDefined(this.disabled ? "true" : undefined)} title=${item.label} @focusin=${() => this.current = path} @click=${(e: Event) => this.clickedNode(e, node)} @dblclick=${(e: Event) => this.doubleClicked(e, node)}>
      <span class="toggle">${isParent ? ICON_EXPAND : undefined}</span>
      ${icon ? html`<span class="icon" style=${ifDefined(colorStyle(item.color))}>${icon}</span>` : undefined}
      <span class="text">${item.label}</span>
      ${item.badge ? html`<span class="badge">${item.badge}</span>` : undefined}
      ${item.itemActions?.length ? html`<span class="actions">${rowButtons(item.itemActions, undefined, this.disabled).map(definition => createField({ library: this.library, context: this.context, settings: this.settings, definition, parentPath: this.path(), clickHandler: e => this.actionClicked(e, definition.name, item) }))}</span>` : undefined}
    </div>`
  }

  /** The line below the children of a node while more of them are loaded or after an error. */
  private renderState(line: Line, current: boolean): TemplateResult {
    const { node, state } = line
    const style = `--formsey-level:${node.level + 1}`
    return state == "failed" ?
      html`<div class="node failed" role="treeitem" data-path=${keyOf(line)} tabindex=${current ? "0" : "-1"} style=${style} aria-level=${node.level + 2} @focusin=${() => this.current = keyOf(line)} @click=${(e: Event) => { e.stopPropagation(); this.retry(node) }}><span class="toggle"></span><span class="text">${translate("formsey.records.failed")}. <u>${translate("formsey.records.retry")}</u></span></div>` :
      html`<div class="node pending" role="treeitem" data-parent=${node.path} style=${style} aria-level=${node.level + 2} aria-disabled="true"><span class="toggle"></span><span class="spinner"></span><span class="text">${translate("formsey.records.loading")}</span></div>`
  }

  protected updated() {
    this.observe()
  }

  private observe() {
    // Observing them again tells whether they are still visible after a page has been added
    this.endObserver?.disconnect()
    this.renderRoot.querySelectorAll(".pending").forEach(line => this.endObserver?.observe(line))
  }

  /** Loads the items again, e.g. after a folder has been added. Without an id all of them. Open nodes stay open. */
  public reload(id?: string) {
    const nodes = id === undefined ? [this.root] : [...this.nodes.values()].filter(node => idOf(node.item) === id)
    const forget = (node: Node) => {
      node.children?.forEach(forget)
      if (node === this.root ? !this.definition?.items : !node.item.children) {
        node.loader.reset()
        node.children = undefined
      }
    }
    nodes.forEach(node => {
      forget(node)
      if (node !== this.root && this.definition?.source && !node.item.children) {
        // It may not have had children before
        node.item = { ...node.item, hasChildren: true }
      }
    })
    this.requestUpdate()
  }

  /** Adds the visible lines below a node and loads the children that are needed. */
  private collect(node: Node) {
    const { loader } = node
    if (!node.children && !loader.loading && !loader.failed && this.definition?.source) {
      loader.replacing = true
      this.load(node)
    }
    node.children?.forEach((child, position) => {
      this.lines.push({ node: child, position })
      if (child.open && this.isParent(child)) {
        this.collect(child)
      }
    })
    if (node === this.root && !node.children?.length) {
      return
    }
    if (loader.failed) {
      this.lines.push({ node, state: "failed", position: 0 })
    } else if (loader.loading || loader.more) {
      this.lines.push({ node, state: "loading", position: 0 })
    }
  }

  private async load(node: Node) {
    const { source, parameters, pageLength = 100 } = this.definition!
    const first = node.loader.replacing
    const loaded = await node.loader.load(source, { parameters, parent: node === this.root ? undefined : node.item, length: pageLength }, items => {
      if (items.length == 0 && first && node.loader.failed) {
        // Keeps the node open, so that the error is visible
        return 0
      }
      const before = first ? [] : node.children || []
      const children = this.createNodes(items, node, before)
      node.children = [...before, ...children]
      return children.length
    })
    if (loaded && first && node === this.root) {
      await this.updateComplete
      this.preselect()
    }
  }

  /** Items that are known already keep their state. */
  private createNodes(items: TreeItem[], parent: Node, siblings: Node[] = []): Node[] {
    const paths = new Set(siblings.map(node => node.path))
    return items.flatMap(item => {
      const path = `${parent.path}/${encodeURIComponent(idOf(item))}`
      if (paths.has(path)) {
        return []
      }
      paths.add(path)
      const node: Node = this.nodes.get(path) || { path, item, level: parent.level + 1, open: !!item.open, loader: new PageLoader(this) }
      this.nodes.set(path, node)
      node.item = item
      node.parent = parent
      if (item.children) {
        node.children = this.createNodes(item.children, node)
        if (item.more !== undefined) {
          node.loader.resume(item.children.length, item.cursor, item.more && !!this.definition?.source)
        }
      }
      return [node]
    })
  }

  private createRoot(): Node {
    return { path: "", item: { id: "", label: "" }, level: -1, open: true, loader: new PageLoader(this) }
  }

  private isParent(node: Node): boolean {
    const { children, loader, item } = node
    return children ? children.length > 0 || loader.more : !!item.hasChildren && !!this.definition?.source
  }

  /** Selects the first item, unless there is a value. */
  private preselect() {
    if (this.definition?.preselect && !this.locked && this.isEmpty()) {
      const first = this.root.children?.find(node => node.item.selectable !== false)
      if (first) {
        this.select(first)
      }
    }
  }

  protected get requiredMessage() {
    return translate("formsey.requiredSelection")
  }

  protected focusControl(): boolean {
    const line = this.lineElements.find(line => line.tabIndex == 0)
    line?.focus()
    return !!line || super.focusControl()
  }

  private select(node: Node) {
    this.current = node.path
    if (this.locked || node.item.selectable === false) {
      return
    }
    this.selectedPath = node.path
    if (this.value !== idOf(node.item)) {
      this.commit(idOf(node.item))
    }
  }

  /** Selects a node with a click or a key that does not only move the focus. */
  private choose(node: Node) {
    this.select(node)
    if (this.definition?.selectOnFocus === false && !this.locked) {
      this.dispatchEvent(new FieldClickEvent(joinPath(this.path(), "accept"), node.item))
    }
  }

  private async toggle(node: Node, open = !node.open) {
    if (!this.isParent(node) || node.open == open) {
      return
    }
    node.open = open
    const others = open && this.definition?.singleOpen ? node.parent?.children?.filter(other => other !== node && other.open) ?? [] : []
    others.forEach(other => other.open = false)
    const hidden = [...others, ...open ? [] : [node]].some(({ path }) => this.current?.startsWith(path + "/"))
    if (hidden) {
      this.current = node.path
    }
    const focused = hidden && !!this.renderRoot.querySelector(".nodes :focus, .nodes>:focus")
    this.requestUpdate()
    await this.updateComplete
    const lines = this.lineElements
    if (focused) {
      lines.find(line => line.dataset.path === node.path)?.focus()
    }
    if (others.length) {
      // What was above it is gone, so it may have moved out of sight
      lines.find(line => line.dataset.path === node.path)?.scrollIntoView({ block: "nearest" })
    }
    if (open) {
      lines.filter(line => line.dataset.path!.startsWith(node.path + "/")).slice(0, 50).forEach(appear)
    }
  }

  private retry(node: Node) {
    const lines = this.lineElements, failed = lines.findIndex(line => line.matches(".failed:focus"))
    if (failed > 0) {
      // This line is removed. The one above it is the parent or the last item that has been loaded
      lines[failed - 1].focus()
    }
    if (!node.children) {
      node.loader.replacing = true
    }
    this.load(node)
  }

  private clickedNode(e: Event, node: Node) {
    e.stopPropagation();
    (<HTMLElement>e.currentTarget).focus()
    if ((<Element>e.target).closest(".toggle") || node.item.selectable === false) {
      this.toggle(node)
    } else {
      this.choose(node)
    }
  }

  private actionClicked(e: FieldClickEvent, name: string | undefined, item: TreeItem) {
    if (e instanceof CustomEvent) {
      e.stopPropagation()
      this.dispatchEvent(new FieldClickEvent(joinPath(this.path(), name), item, undefined, undefined, e))
    }
  }

  /** An item can be dragged. A picture of it follows the pointer. */
  private pressed(e: PointerEvent) {
    const target = e.target as Element, line = target.closest<HTMLElement>(".node")
    const node = this.nodes.get(line?.dataset.path ?? "")
    if (!line || !node || this.disabled || !(node.item.draggable ?? !this.isParent(node)) || target.closest(".actions")) {
      return
    }
    const picture = line.cloneNode(true) as HTMLElement
    picture.querySelectorAll(".toggle, .actions").forEach(element => element.remove());
    ["role", "data-path", "tabindex", "title"].forEach(name => picture.removeAttribute(name))
    picture.className = "node dragging"
    picture.ariaHidden = "true"
    picture.popover = "manual"
    const name = this.path(), around = e.composedPath() as Element[]
    const tell = (phase: DragDetail["phase"], { clientX: x, clientY: y }: PointerEvent) => {
      picture.style.translate = `${x}px ${y}px`
      const send = (target: Element | undefined) => target?.dispatchEvent(new FieldDragEvent<TreeItem>({ name, value: node.item, phase, x, y }))
      send(this)
      if (!this.isConnected) {
        // The application has removed the tree meanwhile, e.g. to show where the item can be dropped
        send(around.find(element => element.isConnected))
      }
    }
    followPointer(e, {
      start: e => {
        if (this.isConnected) {
          this.append(picture)
          picture.showPopover()
        }
        line.toggleAttribute("dragged", true)
        tell("start", e)
      },
      move: e => tell("move", e),
      end: (accept, e) => {
        picture.remove()
        line.toggleAttribute("dragged", false)
        tell(accept ? "drop" : "cancel", e)
      }
    })
  }

  private doubleClicked(e: Event, node: Node) {
    if (!(<Element>e.target).closest(".toggle, .actions") && node.item.selectable !== false) {
      this.toggle(node)
    }
  }

  private keyDown(e: KeyboardEvent) {
    const elements = this.lineElements
    const index = elements.indexOf(e.target as HTMLElement)
    if (index == -1 || e.ctrlKey || e.altKey || e.metaKey) {
      return
    }
    const lines = this.lines.filter(line => line.state != "loading")
    const { node, state } = lines[index]
    const goTo = (next: number) => {
      const line = lines[next]
      if (line) {
        elements[next].focus()
        if (!line.state && this.definition?.selectOnFocus !== false) {
          this.select(line.node)
        }
      }
    }
    switch (e.key) {
      case "ArrowUp":
        goTo(index - 1)
        break;
      case "ArrowDown":
        goTo(index + 1)
        break;
      case "Home":
        goTo(0)
        break;
      case "End":
        goTo(lines.length - 1)
        break;
      case "ArrowRight":
        if (!state && this.isParent(node)) {
          if (!node.open) {
            this.toggle(node, true)
          } else if (lines[index + 1]?.node.parent === node) {
            goTo(index + 1)
          }
        }
        break;
      case "ArrowLeft":
        if (!state && node.open && this.isParent(node)) {
          this.toggle(node, false)
        } else {
          goTo(lines.findIndex(line => !line.state && line.node === (state ? node : node.parent)))
        }
        break;
      case "Enter":
      case " ":
        if (state) {
          this.retry(node)
        } else if (node.item.selectable === false) {
          this.toggle(node)
        } else {
          this.choose(node)
        }
        break;
      default:
        if (e.key.length != 1) {
          return
        }
        // Jumps to the next item that starts with the letter
        const matches = (line: Line) => !line.state && line.node.item.label.toLowerCase().startsWith(e.key.toLowerCase())
        const next = lines.findIndex((line, i) => i > index && matches(line))
        goTo(next == -1 ? lines.findIndex(matches) : next)
    }
    e.preventDefault()
    e.stopPropagation()
  }
}

function idOf(item: TreeItem): string {
  return String(item.id)
}

function keyOf(line: Line): string {
  // An id cannot contain a question mark, see encodeURIComponent
  return line.state ? `${line.node.path}/?${line.state}` : line.node.path
}

getLibrary("native").registerField("tree", "formsey-tree", "@formsey/fields-native/TreeField")
