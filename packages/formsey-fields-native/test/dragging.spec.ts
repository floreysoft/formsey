import { DragDetail, FieldDragEvent, TreeItem } from "@formsey/core";
import { expect } from "@open-wc/testing";
import { html, LitElement } from "lit";
import { repeat } from "lit/directives/repeat.js";
import "../index";
import { openMenu, Sorter, SorterOptions, TreeField } from "../index";
import { accessible, createForm, find, press, record, settled, waitUntil } from "./helpers";

type Pointer = "mouse" | "touch" | "pen"

/** What the browser sends. Without a real pointer nothing can be captured. */
function point(target: EventTarget, type: string, clientX: number, clientY: number, pointerType: Pointer = "mouse", options: PointerEventInit = {}) {
  return target.dispatchEvent(new PointerEvent(type, { bubbles: true, composed: true, cancelable: true, pointerId: 7, isPrimary: true, button: type == "pointermove" ? -1 : 0, clientX, clientY, pointerType, ...options }))
}
const click = (target: EventTarget) => target.dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true, cancelable: true, detail: 1 }))
const wait = (time: number) => new Promise(resolve => setTimeout(resolve, time))

describe("dragging items of a tree", () => {
  const items: TreeItem[] = [
    { id: "words", label: "Words", open: true, children: [
      { id: "text", label: "Text", icon: "Copy", itemActions: [{ name: "help", icon: "Search", tooltip: "Help" }, { name: "hide", text: "Hide" }] },
      { id: "title", label: "Title", draggable: false }
    ] },
    { id: "all", label: "All pictures", draggable: true, itemActions: [{ name: "add", text: "Add" }], children: [{ id: "photo", label: "Photo" }] }
  ]
  const create = async (options = {}) => {
    const form = await createForm([{ type: "tree", name: "x", label: "Parts", items, draggable: true, ...options }])
    const tree = find<TreeField>(form, "x"), drags: DragDetail[] = []
    form.addEventListener("drag", e => { e instanceof FieldDragEvent && drags.push(e.detail) })
    const line = (label: string) => [...tree.querySelectorAll<HTMLElement>(".nodes>.node")].find(line => line.querySelector(".text")!.textContent == label)!
    return { form, tree, drags, line, picture: () => tree.querySelector<HTMLElement>(":scope>.dragging"), clicks: record(form, "click"), changes: record(form, "change") }
  }

  it("tells where an item is and shows a picture of it", async () => {
    const { form, tree, drags, line, picture, changes } = await create()
    point(line("Text"), "pointerdown", 20, 20)
    point(line("Text"), "pointermove", 22, 21)
    expect(drags, "still a click").to.deep.equal([])
    point(line("Text"), "pointermove", 60, 40)
    expect(picture()!.matches(":popover-open")).to.be.true
    expect(picture()!.textContent!.trim(), "without its buttons").to.equal("Text")
    expect(picture()!.getAttribute("aria-hidden")).to.equal("true")
    expect(line("Text").hasAttribute("dragged")).to.be.true
    const { left, top } = picture()!.getBoundingClientRect()
    expect([left > 60 && left < 80, top > 40 && top < 60], "next to the pointer").to.deep.equal([true, true])
    await accessible(form)
    point(window, "pointermove", 300, 200)
    point(window, "pointerup", 301, 201)
    click(line("Text"))
    await settled(form)
    expect(drags.map(({ phase, x, y }) => [phase, x, y])).to.deep.equal([["start", 20, 20], ["move", 60, 40], ["move", 300, 200], ["drop", 300, 200]])
    expect(new Set(drags.map(({ name, value }) => name + ":" + value.id))).to.deep.equal(new Set(["x:text"]))
    expect(picture()).to.be.null
    expect(line("Text").hasAttribute("dragged")).to.be.false
    expect(changes, "the click after it does not select").to.deep.equal([])
    await wait(5)
    point(line("Text"), "pointerdown", 20, 20)
    point(line("Text"), "pointerup", 20, 20)
    click(line("Text"))
    expect(form.value).to.deep.equal({ x: "text" })
    expect(drags.length).to.equal(4)
    expect(tree.querySelectorAll('[tabindex="0"]').length).to.equal(1)
  })

  it("is cancelled with Escape or by the browser", async () => {
    const { drags, line, picture } = await create()
    for (const cancel of [() => press(document.body, "Escape"), () => point(window, "pointercancel", 0, 0), () => point(document.body, "pointerdown", 0, 0)]) {
      point(line("Text"), "pointerdown", 20, 20)
      point(window, "pointermove", 60, 40)
      const event = cancel()
      expect(event === true || (event as Event).defaultPrevented, "does not close something else").to.be.true
      point(window, "pointermove", 80, 40)
      point(window, "pointerup", 80, 40)
      expect(drags.splice(0).map(({ phase }) => phase)).to.deep.equal(["start", "move", "cancel"])
      expect(picture()).to.be.null
      await wait(5)
    }
  })

  it("tells the end to those around the tree if it has been removed meanwhile", async () => {
    const { form, drags, line } = await create()
    const outside: string[] = [], listener = (e: Event) => outside.push((e as FieldDragEvent).detail.phase)
    document.addEventListener("drag", listener)
    const remove = async (form: { definition?: any }) => { form.definition = { type: "form", fields: [] }; await wait(20) }
    point(line("Text"), "pointerdown", 20, 20)
    point(window, "pointermove", 60, 40)
    await remove(form)
    point(window, "pointermove", 80, 40)
    point(window, "pointerup", 80, 40)
    expect(drags.map(({ phase, value }) => phase + ":" + value.id)).to.deep.equal(["start:text", "move:text", "move:text", "drop:text"])
    expect(outside, "each one once").to.deep.equal(["start", "move", "move", "drop"])
    await wait(5)
    const second = await create(), errors: string[] = []
    const failed = (e: ErrorEvent) => { errors.push(e.message); e.preventDefault() }
    window.addEventListener("error", failed)
    point(second.line("Text"), "pointerdown", 20, 20)
    await remove(second.form)
    point(window, "pointermove", 60, 40)
    point(window, "pointerup", 60, 40)
    window.removeEventListener("error", failed)
    document.removeEventListener("drag", listener)
    expect(errors, "removed before it begins").to.deep.equal([])
  })

  it("needs a finger to be held, otherwise it scrolls", async () => {
    const { drags, line } = await create()
    const touch = () => { const event = new Event("touchmove", { bubbles: true, cancelable: true }); line("Text").dispatchEvent(event); return event.defaultPrevented }
    point(line("Text"), "pointerdown", 20, 20, "touch")
    point(line("Text"), "pointermove", 20, 60, "touch")
    expect(touch(), "the tree is scrolled").to.be.false
    await wait(450)
    point(line("Text"), "pointermove", 20, 90, "touch")
    point(line("Text"), "pointerup", 20, 90, "touch")
    expect(drags).to.deep.equal([])
    point(line("Text"), "pointerdown", 20, 20, "touch")
    point(line("Text"), "pointermove", 23, 24, "touch")
    await waitUntil(() => drags.length == 1)
    expect(touch(), "nothing is scrolled").to.be.true
    const menu = new MouseEvent("contextmenu", { bubbles: true, composed: true, cancelable: true })
    line("Text").dispatchEvent(menu)
    expect(menu.defaultPrevented).to.be.true
    point(window, "pointermove", 20, 90, "touch")
    point(window, "pointerup", 20, 90, "touch")
    expect(drags.map(({ phase }) => phase)).to.deep.equal(["start", "move", "drop"])
    expect(touch()).to.be.false
  })

  it("only follows the first button and the pointer that has been pressed", async () => {
    const { drags, line } = await create(), phases = () => drags.map(({ phase }) => phase)
    point(line("Text"), "pointerdown", 20, 20, "mouse", { button: 2 })
    point(window, "pointermove", 60, 40)
    point(window, "pointerup", 60, 40, "mouse", { button: 2 })
    expect(phases(), "the button for the menu").to.deep.equal([])
    const other = { pointerId: 8, isPrimary: false }
    point(line("Text"), "pointerdown", 20, 20)
    point(window, "pointermove", 60, 40, "mouse", other)
    expect(phases()).to.deep.equal([])
    point(window, "pointermove", 60, 40)
    point(window, "pointermove", 90, 90, "mouse", other)
    point(window, "pointerup", 90, 90, "mouse", other)
    point(window, "pointercancel", 90, 90, "mouse", other)
    expect(phases()).to.deep.equal(["start", "move"])
    point(window, "pointerup", 60, 40)
    expect(phases()).to.deep.equal(["start", "move", "drop"])
  })

  it("does not begin if the press opens a menu", async () => {
    const { drags, line } = await create()
    // Ctrl and a click on a Mac
    const menu = new MouseEvent("contextmenu", { bubbles: true, composed: true, cancelable: true, ctrlKey: true })
    point(line("Text"), "pointerdown", 20, 20, "mouse", { ctrlKey: true })
    line("Text").dispatchEvent(menu)
    point(window, "pointermove", 60, 40, "mouse", { ctrlKey: true })
    point(window, "pointerup", 60, 40, "mouse", { ctrlKey: true })
    expect(menu.defaultPrevented).to.be.false
    expect(drags).to.deep.equal([])
    point(line("Text"), "pointerdown", 20, 20, "touch")
    line("Text").dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, composed: true, cancelable: true }))
    await waitUntil(() => drags.length == 1, "a finger is held about as long for both")
    point(window, "pointerup", 20, 20, "touch")
  })

  it("is only possible for some items", async () => {
    const attempt = async ({ drags, line }: Awaited<ReturnType<typeof create>>, label: string, selector?: string) => {
      point(selector ? line(label).querySelector(selector)! : line(label), "pointerdown", 20, 20)
      point(window, "pointermove", 60, 40)
      point(window, "pointerup", 60, 40)
      await wait(5)
      return drags.splice(0).length > 0
    }
    const dragged = async (options = {}) => {
      const tree = await create(options), result: boolean[] = []
      for (const label of ["Words", "Text", "Title", "All pictures"]) {
        result.push(await attempt(tree, label))
      }
      return result
    }
    expect(await dragged()).to.deep.equal([false, true, false, true])
    expect(await dragged({ draggable: undefined }), "as before").to.deep.equal([false, false, false, false])
    expect(await dragged({ disabled: true })).to.deep.equal([false, false, false, false])
    expect(await attempt(await create(), "Text", ".actions button"), "a button").to.be.false
  })

  it("has buttons that tell the item and do not choose it", async () => {
    const { form, tree, line, clicks, changes } = await create({ draggable: undefined, selectOnFocus: false })
    const buttons = () => [...line("Text").querySelectorAll<HTMLElement>(".actions button")]
    expect(tree.querySelectorAll(".actions").length).to.equal(2)
    line("Text").focus()
    await settled(form)
    await accessible(form)
    expect(buttons().map(button => button.getAttribute("aria-label") || button.textContent)).to.deep.equal(["Help", "Hide"])
    buttons()[0].click()
    line("All pictures").querySelector(".actions button")!.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }))
    await settled(form)
    expect(!!line("Photo"), "opened by a double click on a button").to.be.false
    expect(clicks.map(({ name, value }) => [name, value.id])).to.deep.equal([["x.help", "text"]])
    expect(changes).to.deep.equal([])
    // Only the line with the focus shows its buttons, so that there is a single tab stop
    if (matchMedia("(hover: hover)").matches) {
      expect(getComputedStyle(buttons()[0]).visibility).to.equal("visible")
      line("Title").focus()
      expect(getComputedStyle(buttons()[0]).visibility).to.equal("hidden")
    }
  })
})

/** An entry that is drawn by a component. Only its header can be dragged. */
class TestStep extends HTMLElement {
  constructor() {
    super()
    this.attachShadow({ mode: "open" }).innerHTML = "<style>:host{display:block;height:40px}header{height:20px}</style><header><b>Header</b><input></header><p>Content</p>"
  }
  get header() {
    return this.shadowRoot!.querySelector("header")!
  }
}
customElements.define("test-step", TestStep)

class TestSteps extends LitElement {
  static properties = { names: {} }
  declare names: string[]
  declare options: SorterOptions<string>
  moves: [number, number][] = []
  sorter!: Sorter<string>
  /** What the application does after an update. */
  after = () => { }

  constructor() {
    super()
    this.names = ["a", "b", "c", "d"]
  }
  /** Before the element is connected. */
  setup(options: SorterOptions<string>, own = true) {
    this.sorter = new Sorter(this, () => this.list, () => this.steps, (from, to) => {
      this.moves.push([from, to])
      const names = [...this.names]
      names.splice(to, 0, ...names.splice(from, 1))
      this.names = names
    }, { ...own ? { handle: (i: number) => this.steps[i]?.header } : {}, ...options })
  }
  updated() {
    this.after()
  }
  get list() {
    return this.renderRoot.querySelector<HTMLElement>(".list")
  }
  get steps() {
    return [...this.renderRoot.querySelectorAll<TestStep>("test-step")]
  }
  render() {
    return html`<div class="area" style="height:200px;overflow:auto"><div class="list">${repeat(this.names, name => name, (name, i) => html`<test-step data-name=${name} ?dragged=${this.sorter.dragged === i}></test-step>`)}</div></div><div class="keys">${this.names.map((name, i) => this.sorter.handle(i, "Move " + name))}</div>`
  }
}
customElements.define("test-steps", TestSteps)

describe("Sorter with options", () => {
  let steps: TestSteps
  const create = async (options: SorterOptions<string> = {}, own = true) => {
    steps = document.createElement("test-steps") as TestSteps
    steps.style.cssText = "position:fixed;inset:0 auto auto 0;width:300px"
    steps.setup(options, own)
    document.body.append(steps)
    await steps.updateComplete
  }
  const order = () => steps.names.join("")
  const shifts = () => steps.steps.map(step => Math.round(new DOMMatrix(getComputedStyle(step).transform).m42))
  const marker = () => document.querySelector<HTMLElement>("body>[popover]")
  const header = (name: string) => steps.steps.find(step => step.dataset.name == name)!.header
  const handle = (index: number, list = steps) => {
    const button = list.renderRoot.querySelectorAll<HTMLElement>(".fs-move")[index]
    // Without a real pointer nothing can be captured
    button.setPointerCapture = () => { }
    return button
  }
  const frames = async () => { for (let i = 0; i < 3; i++) { await new Promise(resolve => requestAnimationFrame(resolve)) } }
  const drop = async (y: number) => { point(window, "pointerup", 10, y); await steps.updateComplete; await wait(5) }
  afterEach(() => steps.remove())

  it("drags an entry with an element in a shadow root", async () => {
    await create()
    const clicks: Event[] = []
    steps.addEventListener("click", e => clicks.push(e))
    const bold = header("a").querySelector("b")!
    point(bold, "pointerdown", 10, 10)
    point(bold, "pointermove", 10, 12)
    point(bold, "pointerup", 10, 12)
    click(bold)
    expect(steps.sorter.dragged).to.be.undefined
    expect(clicks.length, "stays a click").to.equal(1)
    point(bold, "pointerdown", 10, 10)
    point(bold, "pointermove", 10, 75)
    await steps.updateComplete
    expect(steps.sorter.dragged).to.equal(0)
    expect(steps.steps[0].hasAttribute("dragged") && steps.list!.hasAttribute("sorting")).to.be.true
    expect(shifts()).to.deep.equal([65, -40, -40, 0])
    point(window, "pointerup", 10, 75)
    click(bold)
    await steps.updateComplete
    steps.shadowRoot!.getAnimations().forEach(animation => animation.finish())
    expect(order()).to.equal("bcad")
    expect(clicks.length, "the click after it").to.equal(1)
    expect(shifts()).to.deep.equal([0, 0, 0, 0])
    expect(steps.list!.hasAttribute("sorting")).to.be.false
    await wait(5)
    for (const target of [header("a").querySelector("input")!, steps.steps[1].shadowRoot!.querySelector("p")!]) {
      point(target, "pointerdown", 10, 10)
      point(window, "pointermove", 10, 100)
      expect(steps.sorter.dragged, target.localName).to.be.undefined
      await drop(100)
    }
    point(bold, "pointerdown", 10, 90)
    point(window, "pointermove", 10, 0)
    press(document.body, "Escape")
    await steps.updateComplete
    expect(steps.sorter.dragged).to.be.undefined
    expect(order()).to.equal("bcad")
  })

  it("waits until a finger has been held", async () => {
    await create()
    point(header("a"), "pointerdown", 10, 10, "touch")
    await waitUntil(() => steps.sorter.dragged == 0)
    await steps.updateComplete
    expect(steps.steps[0].hasAttribute("dragged"), "can be seen without a movement").to.be.true
    point(window, "pointermove", 10, 35, "touch")
    await drop(35)
    expect(order()).to.equal("bacd")
  })

  it("only goes to positions that are allowed", async () => {
    // "a" stays before "c"
    const allowed = (from: number, to: number) => {
      const names = [...steps.names]
      names.splice(to, 0, ...names.splice(from, 1))
      return names.indexOf("a") < names.indexOf("c")
    }
    await create({ canMove: allowed })
    point(header("a"), "pointerdown", 10, 10)
    point(window, "pointermove", 10, 120)
    expect(shifts(), "goes to the nearest one").to.deep.equal([110, -40, 0, 0])
    await drop(120)
    expect(order()).to.equal("bacd")
    point(header("c"), "pointerdown", 10, 90)
    point(window, "pointermove", 10, 55)
    expect(shifts()).to.deep.equal([0, 0, -35, 0])
    await drop(55)
    expect(steps.moves, "nothing has to be done").to.deep.equal([[0, 1]])
    // With the keys: over the positions in between
    steps.names = ["b", "a", "c", "d"]
    steps.moves = []
    const keys = () => [...steps.renderRoot.querySelectorAll(".keys>.fs-move")]
    await steps.updateComplete
    press(keys()[1], "ArrowDown")
    await steps.updateComplete
    expect(steps.moves, "neither behind c nor at the end").to.deep.equal([])
    press(keys()[2], "ArrowUp")
    press(keys()[2], "ArrowDown")
    await steps.updateComplete
    expect(steps.moves).to.deep.equal([[2, 3]])
  })

  it("jumps over positions with the keys", async () => {
    await create({ canMove: (from, to) => to != 1 }, false)
    press(steps.renderRoot.querySelector(".fs-move")!, "ArrowDown")
    await steps.updateComplete
    expect(steps.moves).to.deep.equal([[0, 2]])
  })

  it("ends with Escape if the own button is dragged", async () => {
    await create({}, false)
    const button = handle(0), keys: string[] = []
    steps.addEventListener("keydown", e => keys.push(e.key))
    press(button, "Escape")
    expect(keys.splice(0), "nothing is dragged").to.deep.equal(["Escape"])
    point(button, "pointerdown", 10, 10)
    point(button, "pointermove", 10, 75)
    await steps.updateComplete
    expect(steps.sorter.dragged).to.equal(0)
    expect(press(button, "Escape").defaultPrevented).to.be.true
    expect(keys, "does not close a dialog around the list").to.deep.equal([])
    expect(steps.sorter.dragged).to.be.undefined
    point(button, "pointermove", 10, 100)
    point(button, "pointerup", 10, 100)
    await steps.updateComplete
    expect(steps.steps.map(step => step.style.transform)).to.deep.equal(["", "", "", ""])
    expect(steps.moves).to.deep.equal([])
  })

  it("neither selects a text nor lets the browser drag something meanwhile", async () => {
    await create()
    // The first one does not leave its shadow root
    const prevented = (target: EventTarget) => [["selectstart", false], ["dragstart", true]].map(([type, composed]) => {
      const event = new Event(type as string, { bubbles: true, composed: composed as boolean, cancelable: true })
      target.dispatchEvent(event)
      return event.defaultPrevented
    })
    const bold = header("a").querySelector("b")!, targets = [bold, steps.list!, document.body]
    const all = (value: boolean) => targets.map(() => [value, value])
    expect(targets.map(prevented)).to.deep.equal(all(false))
    point(bold, "pointerdown", 10, 10)
    expect(targets.map(prevented), "pressed").to.deep.equal(all(true))
    point(window, "pointermove", 10, 75)
    expect(targets.map(prevented), "dragged").to.deep.equal(all(true))
    await drop(75)
    expect(targets.map(prevented), "released").to.deep.equal(all(false))
  })

  it("follows the pointer when something is scrolled", async () => {
    for (const scroll of [() => steps.renderRoot.querySelector<HTMLElement>(".area"), undefined]) {
      await create({ scroll })
      steps.names = [..."abcdefghijklmnop"]
      await steps.updateComplete
      const area = steps.renderRoot.querySelector(".area")!, top = () => steps.steps[0].getBoundingClientRect().top
      point(header("a"), "pointerdown", 10, 10)
      point(window, "pointermove", 10, 100)
      expect(top()).to.equal(90)
      area.scrollTop = 200
      await frames()
      expect(top(), "stays at the pointer").to.equal(90)
      expect(area.scrollTop).to.equal(200)
      await drop(100)
      expect(steps.moves).to.deep.equal([[0, 7]])
      area.scrollTop = 0
      await frames()
      expect(steps.steps.some(step => step.style.transform), "released").to.be.false
      steps.remove()
    }
  })

  it("lets the user scroll away from the list", async () => {
    await create()
    const area = steps.renderRoot.querySelector(".area")!
    steps.list!.style.marginBottom = "500px"
    point(header("a"), "pointerdown", 10, 10)
    point(window, "pointermove", 10, 100)
    area.scrollTop = 300
    await frames()
    expect(area.scrollTop, "is not pulled back").to.equal(300)
    await drop(100)
    expect(steps.moves).to.deep.equal([[0, 3]])
  })

  it("follows a finger that has not moved yet when something is scrolled", async () => {
    await create()
    steps.names = [..."abcdefghijklmnop"]
    await steps.updateComplete
    point(header("c"), "pointerdown", 10, 90, "touch")
    await waitUntil(() => steps.sorter.dragged == 2)
    steps.renderRoot.querySelector(".area")!.scrollTop = 80
    await frames()
    expect(steps.steps[2].getBoundingClientRect().top).to.equal(80)
    await drop(90)
    expect(steps.moves).to.deep.equal([[2, 4]])
  })

  it("ends if the list is removed, and can be used again afterwards", async () => {
    for (const own of [true, false]) {
      await create({}, own)
      const pressed = () => own ? header("a") : handle(0)
      point(pressed(), "pointerdown", 10, 10)
      point(pressed(), "pointermove", 10, 75)
      expect(steps.sorter.dragged).to.equal(0)
      steps.remove()
      point(window, "pointerup", 10, 75)
      await wait(5)
      expect(steps.moves, "own handle: " + own).to.deep.equal([])
      document.body.append(steps)
      await steps.updateComplete
      expect(steps.sorter.dragged).to.be.undefined
      expect(steps.steps.some(step => step.style.transform || step.hasAttribute("dragged")) || steps.list!.hasAttribute("sorting")).to.be.false
      point(pressed(), "pointerdown", 10, 10)
      point(pressed(), "pointermove", 10, 75)
      point(pressed(), "pointerup", 10, 75)
      await steps.updateComplete
      expect(order(), "own handle: " + own).to.equal("bcad")
      await wait(5)
      steps.remove()
    }
  })

  it("keeps the focus when an entry is dropped", async () => {
    await create()
    const focused = () => (steps.shadowRoot!.activeElement as TestStep | null)?.dataset.name
    const other = document.body.appendChild(document.createElement("button"))
    for (const [name, from, to, expected] of [["a", 10, 130, "bcda"], ["a", 130, 0, "abcd"], ["d", 130, 0, "dabc"], ["d", 10, 130, "abcd"]] as const) {
      header(name).querySelector("input")!.focus()
      point(header(name), "pointerdown", 10, from)
      point(window, "pointermove", 10, to)
      await drop(to)
      expect(order()).to.equal(expected)
      expect(focused(), name + " to " + to).to.equal(name)
    }
    steps.after = () => other.focus()
    point(header("a"), "pointerdown", 10, 10)
    point(window, "pointermove", 10, 130)
    await drop(130)
    expect(order()).to.equal("bcda")
    expect(document.activeElement === other, "the application has moved it").to.be.true
    other.remove()
  })

  it("only drags the inner one of two lists", async () => {
    for (const own of [true, false]) {
      await create()
      const inner = document.createElement("test-steps") as TestSteps
      inner.setup({}, own)
      header("a").append(inner)
      await inner.updateComplete
      const pressed = own ? inner.steps[0].header : handle(0, inner)
      point(pressed, "pointerdown", 10, 10)
      point(pressed, "pointermove", 10, 75)
      expect([steps.sorter.dragged, inner.sorter.dragged], "own handle: " + own).to.deep.equal([undefined, 0])
      point(pressed, "pointerup", 10, 75)
      await wait(5)
      expect([steps.moves, inner.moves]).to.deep.equal([[], [[0, 2]]])
      point(header("a").querySelector("b")!, "pointerdown", 10, 10)
      point(window, "pointermove", 10, 75)
      expect([steps.sorter.dragged, inner.sorter.dragged], "the outer one").to.deep.equal([0, undefined])
      await drop(75)
      steps.remove()
    }
  })

  it("makes room including the gap between the entries", async () => {
    await create()
    steps.list!.style.cssText = "display:flex;flex-direction:column;gap:10px"
    for (const [name, from, to, expected] of [["a", 10, 120, [110, -50, -50, 0]], ["d", 160, 60, [0, 50, 50, -100]]] as const) {
      const others = () => steps.steps.filter(step => step.dataset.name != name).map(step => Math.round(step.getBoundingClientRect().top))
      point(header(name), "pointerdown", 10, from)
      point(window, "pointermove", 10, to)
      expect(shifts()).to.deep.equal(expected)
      const before = others()
      await drop(to)
      steps.shadowRoot!.getAnimations().forEach(animation => animation.finish())
      expect(others(), "nothing jumps").to.deep.equal(before)
    }
  })

  it("does not move anything if the entries have changed meanwhile", async () => {
    await create()
    point(header("a"), "pointerdown", 10, 10)
    point(window, "pointermove", 10, 75)
    steps.names = ["b", "a", "c", "d"]
    await steps.updateComplete
    await steps.updateComplete
    expect(steps.sorter.dragged, "is cancelled at once").to.be.undefined
    expect(steps.steps.some(step => step.hasAttribute("dragged")) || steps.list!.hasAttribute("sorting")).to.be.false
    expect(steps.steps.map(step => step.style.transform)).to.deep.equal(["", "", "", ""])
    await drop(75)
    expect(order()).to.equal("bacd")
    expect(steps.moves).to.deep.equal([])
  })

  it("does not drag an entry by the menu in it", async () => {
    await create({ handle: i => steps.steps[i] })
    const [entry] = steps.steps, items = [{ name: "a", text: "A" }, { name: "b", text: "B" }]
    const choice = openMenu(items, entry.header, { container: entry.shadowRoot! })
    const menu = entry.shadowRoot!.querySelector<LitElement>("formsey-menu")!
    await menu.updateComplete
    const item = menu.shadowRoot!.querySelectorAll("button")[1]
    point(item, "pointerdown", 20, 20)
    point(item, "pointermove", 25, 25)
    expect(steps.sorter.dragged).to.be.undefined
    point(item, "pointerup", 25, 25)
    click(item)
    expect(menu.isConnected, "an item has been chosen").to.be.false
    expect(await choice).to.equal(items[1])
  })

  it("shows where something from outside is added", async () => {
    const added: [string, number][] = []
    await create({ insert: (value, to) => { added.push([value, to]); steps.names = [...steps.names.slice(0, to), value, ...steps.names.slice(to)] }, canInsert: (value, to) => value != "never" && (value != "last" || to == steps.names.length) })
    const offer = (phase: DragDetail["phase"], y: number, value = "x", x = 100) => steps.sorter.offer({ value, phase, x, y })
    const line = () => { const box = marker()!.getBoundingClientRect(); return [box.left, box.top + box.height / 2, box.width] }
    expect(offer("start", 50, "x", 900), "somewhere else").to.be.undefined
    expect(!!marker()).to.be.false
    expect(offer("move", 65)).to.equal(2)
    const { left, width } = steps.list!.getBoundingClientRect()
    expect(line()).to.deep.equal([left, 80, width])
    expect(offer("move", 5)).to.equal(0)
    expect(line()[1]).to.equal(2)
    expect(offer("move", 65, "x", 900)).to.be.undefined
    expect(!!marker(), "has left the list").to.be.false
    expect(offer("move", 5, "never")).to.be.undefined
    expect(!!marker()).to.be.false
    expect(offer("move", 5, "last"), "the nearest one").to.equal(4)
    expect(line()[1]).to.equal(158)
    expect(offer("cancel", 5)).to.be.undefined
    expect(!!marker()).to.be.false
    expect(added).to.deep.equal([])
    offer("move", 65)
    expect(offer("drop", 65)).to.equal(2)
    expect(offer("drop", 65, "x", 900)).to.be.undefined
    await steps.updateComplete
    expect(added).to.deep.equal([["x", 2]])
    expect(order()).to.equal("abxcd")
    expect(!!marker()).to.be.false
    steps.names = []
    await steps.updateComplete
    expect(offer("drop", 5), "an empty list has no height").to.be.undefined
  })

  it("does not add something that is dropped on what lies above the list", async () => {
    const added: number[] = []
    await create({ insert: (value, to) => { added.push(to) } })
    const offer = (phase: DragDetail["phase"] = "move") => steps.sorter.offer({ value: "x", phase, x: 100, y: 65 })
    const above = document.body.appendChild(document.createElement("div"))
    above.style.cssText = "position:fixed;inset:0 auto auto 0;width:300px;height:100px;z-index:1"
    // Like a tree in a form
    above.attachShadow({ mode: "open" }).innerHTML = "<p style='height:100px;margin:0'>Tree</p>"
    expect(offer()).to.be.undefined
    expect(!!marker()).to.be.false
    expect(offer("drop")).to.be.undefined
    expect(added).to.deep.equal([])
    above.style.pointerEvents = "none"
    expect(offer(), "a picture").to.equal(2)
    // In the same shadow root as the list
    steps.renderRoot.append(above)
    expect(offer()).to.equal(2)
    above.style.pointerEvents = ""
    expect(offer()).to.be.undefined
    above.remove()
    steps.renderRoot.querySelector<HTMLElement>(".area")!.style.pointerEvents = "none"
    expect(offer(), "the page behind the list").to.equal(2)
    expect(offer("drop")).to.equal(2)
    expect(added).to.deep.equal([2])
  })

  it("finds the list in the slot of the area", async () => {
    const around = document.body.appendChild(document.createElement("div"))
    around.attachShadow({ mode: "open" }).innerHTML = "<div style='position:fixed;inset:0 auto auto 0;width:300px;height:200px'><slot></slot></div>"
    await create({ insert: () => { }, scroll: () => around.shadowRoot!.querySelector("div") })
    around.append(steps)
    expect(steps.sorter.offer({ value: "x", phase: "move", x: 100, y: 65 })).to.equal(2)
    around.remove()
  })

  it("does not leave the line behind", async () => {
    await create({ insert: () => { } })
    const offer = () => steps.sorter.offer({ value: "x", phase: "move", x: 100, y: 65 })
    for (const type of ["pointerup", "pointercancel"]) {
      offer()
      expect(marker()).to.exist
      point(window, type, 10, 65)
      expect(!!marker(), type).to.be.false
    }
    offer()
    steps.remove()
    expect(!!marker(), "the list has been removed").to.be.false
  })

  it("moves the line when something is scrolled", async () => {
    const added: number[] = []
    await create({ scroll: () => steps.renderRoot.querySelector(".area"), insert: (value, to) => { added.push(to) } })
    steps.names = [..."abcdefghijklmnop"]
    await steps.updateComplete
    const line = () => marker()!.getBoundingClientRect().top + 2
    steps.sorter.offer({ value: "x", phase: "move", x: 100, y: 95 })
    expect(line()).to.equal(80)
    steps.renderRoot.querySelector(".area")!.scrollTop = 90
    await waitUntil(() => line() != 80, "the line moves")
    expect(line(), "between two entries again").to.equal(110)
    expect(steps.sorter.offer({ value: "x", phase: "drop", x: 100, y: 95 })).to.equal(5)
    expect(added).to.deep.equal([5])
  })

  it("scrolls faster the further the pointer is outside", async () => {
    await create({ scroll: () => steps.renderRoot.querySelector(".area") })
    steps.names = Array.from({ length: 300 }, (_, i) => "n" + i)
    await steps.updateComplete
    const area = steps.renderRoot.querySelector(".area")!
    const speed = async (y: number) => {
      area.scrollTop = 0
      point(header("n0"), "pointerdown", 10, 10)
      point(window, "pointermove", 10, y)
      let last = area.scrollTop, fastest = 0
      for (let i = 0; i < 12; i++) {
        await new Promise(resolve => requestAnimationFrame(resolve))
        fastest = Math.max(fastest, area.scrollTop - last)
        last = area.scrollTop
      }
      press(document.body, "Escape")
      await wait(5)
      return fastest
    }
    expect(await speed(180)).to.be.within(1, 10)
    expect(await speed(300)).to.be.within(25, 30)
  })

  it("scrolls near the edges", async () => {
    await create({ scroll: () => steps.renderRoot.querySelector(".area"), insert: () => { } })
    steps.names = [..."abcdefghijklmnop"]
    await steps.updateComplete
    const area = steps.renderRoot.querySelector(".area")!
    point(header("a"), "pointerdown", 10, 10)
    point(window, "pointermove", 10, 190)
    await waitUntil(() => area.scrollTop + area.clientHeight >= area.scrollHeight - 1, "the end")
    await drop(190)
    expect(order()).to.equal("bcdefghijklmnopa")
    const offer = (phase: DragDetail["phase"]) => steps.sorter.offer({ value: "x", phase, x: 50, y: 5 })
    offer("move")
    await waitUntil(() => area.scrollTop == 0, "the start")
    expect(offer("cancel")).to.be.undefined
    area.scrollTop = 100
    await wait(60)
    expect(area.scrollTop, "only while something is dragged").to.equal(100)
  })
})
