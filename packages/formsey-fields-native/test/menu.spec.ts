import { ButtonFieldDefinition, FieldClickEvent, Form, MenuItem } from "@formsey/core";
import { expect } from "@open-wc/testing";
import "../index";
import { Menu, openMenu, PopupController, PopupSectionField } from "../index";
import { accessible, createForm, find, OPTIONS, press, query, record, settled } from "./helpers";

const ITEMS: MenuItem[] = [
  { name: "copy", text: "Copy", icon: "Copy", shortcut: "Ctrl+C" },
  { name: "paste", text: "Paste", disabled: true },
  { separator: true },
  { name: "grid", text: "Show grid", checked: true },
  { name: "ruler", text: "Show ruler", checked: false }
]
const BUTTON = { type: "button", name: "edit", text: "Edit", buttonType: "menu", items: ITEMS }

/** The open menu, wherever it is. */
function openedMenu(root: Document | ShadowRoot = document): Menu | undefined {
  for (const element of root.querySelectorAll("*")) {
    const menu = element instanceof Menu ? element : element.shadowRoot && openedMenu(element.shadowRoot)
    if (menu) {
      return menu
    }
  }
}
const box = () => openedMenu()!.shadowRoot!.querySelector<HTMLElement>(".menu")!
const entries = () => [...box().querySelectorAll<HTMLElement>("button")]
const texts = () => entries().map(entry => entry.querySelector(".text")!.textContent)
const focused = () => openedMenu()?.shadowRoot!.activeElement as HTMLElement | null
const active = (form: Form) => form.querySelector("formsey-styled-form")!.shadowRoot!.activeElement
const shown = async () => { await openedMenu()!.updateComplete }

/** What the browser sends for the first or second click with a mouse. */
function click(target: Element, clientX: number, clientY: number, detail = 1) {
  const options = { bubbles: true, composed: true, cancelable: true, clientX, clientY }
  target.dispatchEvent(new PointerEvent("pointerdown", { ...options, pointerType: "mouse" }))
  for (const type of ["mousedown", "mouseup", "click", ...detail == 2 ? ["dblclick"] : []]) {
    target.dispatchEvent(new MouseEvent(type, { ...options, detail }))
  }
}
/** The last click with the mouse is long ago. */
const later = () => new Promise(resolve => setTimeout(resolve, 1100))

describe("menu of a button", () => {
  afterEach(() => openedMenu()?.close(false))

  it("shows its items and tells which one has been chosen", async () => {
    const form = await createForm([{ ...BUTTON, name: "file" }, BUTTON])
    const clicks = record(form, "click"), button = query(form, "edit", "button")
    await accessible(form)
    expect(button.getAttribute("aria-haspopup")).to.equal("menu")
    expect(button.getAttribute("aria-expanded")).to.equal("false")
    button.click()
    await settled(form)
    await accessible(form)
    expect(clicks, "opening is no click").to.deep.equal([])
    expect(button.getAttribute("aria-expanded")).to.equal("true")
    expect(box().getAttribute("role")).to.equal("menu")
    expect(box().getAttribute("aria-label")).to.equal("Edit")
    expect(texts()).to.deep.equal(["Copy", "Paste", "Show grid", "Show ruler"])
    expect(entries().map(entry => [entry.getAttribute("role"), entry.getAttribute("aria-checked"), entry.getAttribute("aria-disabled")])).to.deep.equal([
      ["menuitem", null, null], ["menuitem", null, "true"], ["menuitemcheckbox", "true", null], ["menuitemcheckbox", "false", null]
    ])
    expect(box().querySelectorAll("hr").length).to.equal(1)
    expect(entries().map(entry => !!entry.querySelector("fs-icon"))).to.deep.equal([true, false, true, false])
    const starts = entries().map(entry => entry.querySelector(".text")!.getBoundingClientRect().left)
    expect(new Set(starts).size, "the texts are below each other").to.equal(1)
    entries()[1].click()
    expect(openedMenu(), "a disabled item does nothing").to.exist
    entries()[2].click()
    await settled(form)
    expect(!!openedMenu()).to.be.false
    expect(clicks).to.deep.equal([{ name: "edit.grid", value: ITEMS[3] }])
    expect(active(form) === button, "the button has the focus again").to.be.true
    expect(button.getAttribute("aria-expanded")).to.equal("false")
  })

  it("asks for the items each time it opens and leaves out needless lines", async () => {
    const line = { separator: true }
    let items: MenuItem[] = [line, line, { name: "a", text: "A" }, line, line, { name: "b", text: "B" }, line, line], asked = 0
    const form = await createForm([{ type: "button", name: "x", icon: "Plus", tooltip: "Add", buttonType: "menu", items: () => { asked++; return items } }])
    const button = query(form, "x", "button")
    expect(asked, "not before it opens").to.equal(0)
    expect(button.querySelector(".chevron"), "only an icon").to.be.null
    button.click()
    await settled(form)
    expect([...box().children].map(child => child.localName)).to.deep.equal(["button", "hr", "button"])
    expect(box().getAttribute("aria-label")).to.equal("Add")
    button.click()
    await settled(form)
    expect(!!openedMenu(), "another click closes it").to.be.false
    items = [line]
    button.click()
    await settled(form)
    expect(asked).to.equal(2)
    expect(!!openedMenu(), "nothing to choose from").to.be.false
    expect(button.getAttribute("aria-expanded")).to.equal("false")
  })

  it("is used with the keyboard", async () => {
    await later()
    const form = await createForm([{ ...BUTTON, items: [...ITEMS.slice(0, 2), { name: "print", text: "Print" }] }, { type: "string", name: "s", label: "S" }])
    const clicks = record(form, "click"), button = query(form, "edit", "button")
    button.focus()
    expect(press(button, "ArrowDown").defaultPrevented).to.be.true
    await settled(form)
    const labels: (string | null | undefined)[] = [], keys: string[] = []
    const key = (name: string) => { const event = press(focused()!, name); labels.push(focused()?.querySelector(".text")?.textContent); return event }
    form.addEventListener("keydown", e => keys.push(e.key))
    expect(focused() === entries()[0], "starts with the first one").to.be.true
    for (const name of ["ArrowDown", "ArrowDown", "ArrowDown", "ArrowUp", "Home", "End", "p", "p"]) {
      key(name)
    }
    expect(labels).to.deep.equal(["Paste", "Print", "Copy", "Print", "Copy", "Print", "Paste", "Print"])
    const repeated = new KeyboardEvent("keydown", { key: "Enter", repeat: true, bubbles: true, composed: true, cancelable: true })
    focused()!.dispatchEvent(repeated)
    expect(repeated.defaultPrevented, "the key that has opened the menu is still pressed").to.be.true
    expect(key("Enter").defaultPrevented, "the browser clicks the item").to.be.false
    press(focused()!, "Escape")
    expect(keys, "nothing around the menu reacts").to.deep.equal([])
    await settled(form)
    expect(!!openedMenu()).to.be.false
    expect(active(form) === button).to.be.true
    press(button, "ArrowUp")
    await settled(form)
    press(focused()!, "Tab")
    await settled(form)
    expect(!!openedMenu()).to.be.false
    expect(active(form) === button, "Tab goes on from here").to.be.true
    expect(clicks).to.deep.equal([])
  })

  it("does not mark an item if it is opened with the mouse, and follows the mouse", async () => {
    const form = await createForm([BUTTON]), button = query(form, "edit", "button")
    click(button, 10, 10)
    await settled(form)
    expect(focused() === box()).to.be.true
    entries()[3].dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerType: "mouse" }))
    expect(focused() === entries()[3]).to.be.true
    press(focused()!, "ArrowUp")
    expect(focused() === entries()[2]).to.be.true
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true }))
    await settled(form)
    expect(!!openedMenu(), "a click outside closes it").to.be.false
    expect(button.getAttribute("aria-expanded")).to.equal("false")
  })

  it("stays open until the click if its button gets the focus", async () => {
    const form = await createForm([BUTTON]), button = query(form, "edit", "button")
    click(button, 10, 10)
    await settled(form)
    // The browser does this before the click
    button.focus()
    await settled(form)
    expect(openedMenu()).to.exist
    click(button, 10, 10)
    await settled(form)
    expect(!!openedMenu()).to.be.false
    expect(active(form) === button).to.be.true
  })

  it("shows headings, tells the popup around it and is busy while the application works", async () => {
    let finish = () => { }
    const items = ["File", "File", "Edit"].map((group, i) => ({ name: "m" + i, text: "Item " + i, group }))
    const form = await createForm([{ type: "popupSection", name: "p", trigger: { type: "button", text: "More" }, fields: [{ ...BUTTON, name: undefined, items }] }])
    const events: FieldClickEvent[] = [], section = find<PopupSectionField>(form, "p")
    form.addEventListener("click", e => {
      if (e instanceof FieldClickEvent) {
        events.push(e)
        e.waitUntil(new Promise<void>(resolve => finish = resolve))
      }
    })
    await section.open()
    await settled(form)
    const button = query(form, "p", ".popup button")
    button.click()
    await settled(form)
    expect([...box().querySelectorAll(".og")].map(group => [group.getAttribute("role"), group.querySelector(".oh")!.textContent, group.querySelectorAll("button").length])).to.deep.equal([["group", "File", 2], ["group", "Edit", 1]])
    await accessible(form)
    entries()[2].click()
    await settled(form)
    expect(events.map(event => event.detail.name)).to.deep.equal(["p.m2"])
    expect(events[0].closeable === section, "the popup can be closed").to.be.true
    expect(section.visible, "stays open").to.be.true
    expect(button.getAttribute("aria-busy")).to.equal("true")
    finish()
    await settled(form)
    expect(button.getAttribute("aria-busy")).to.be.null
  })

  it("does nothing if the button has been disabled meanwhile", async () => {
    const form = await createForm([BUTTON]), clicks = record(form, "click")
    query(form, "edit", "button").click()
    await settled(form)
    const item = entries()[0]
    form.definition = { type: "form", fields: [{ ...BUTTON, disabled: true }] } as any
    await settled(form)
    expect(!!openedMenu()).to.be.false
    item.click()
    await settled(form)
    expect(clicks).to.deep.equal([])
  })

  it("is not shown as open if its items cannot be read", async () => {
    const form = await createForm([BUTTON]), failure = new Error("no items")
    let reason: unknown
    await (find(form, "edit") as any).openMenu(() => { throw failure }).catch((e: unknown) => reason = e)
    await settled(form)
    expect(reason, "is not hidden").to.equal(failure)
    expect(query(form, "edit", "button").getAttribute("aria-expanded")).to.equal("false")
  })

  it("closes when its button is removed", async () => {
    const form = await createForm([BUTTON])
    query(form, "edit", "button").click()
    await settled(form)
    expect(openedMenu()).to.exist
    form.definition = { type: "form", fields: [] } as any
    await settled(form)
    expect(!!openedMenu()).to.be.false
  })

  it("other buttons do not change", async () => {
    const buttons: Partial<ButtonFieldDefinition>[] = [{ buttonType: "menu" }, { items: ITEMS }]
    const form = await createForm(buttons.map((button, i) => ({ type: "button", name: "b" + i, text: "B", ...button })))
    const clicks = record(form, "click")
    for (const name of ["b0", "b1"]) {
      const button = query(form, name, "button")
      expect(button.hasAttribute("aria-haspopup") || button.hasAttribute("aria-expanded") || !!button.querySelector(".chevron")).to.be.false
      button.click()
    }
    await settled(form)
    expect(clicks.map(click => click.name)).to.deep.equal(["b0", "b1"])
    expect(!!openedMenu()).to.be.false
  })
})

describe("openMenu()", () => {
  let place: HTMLElement
  beforeEach(() => { place = document.body.appendChild(document.createElement("div")) })
  afterEach(() => { openedMenu()?.close(false); place.remove() })

  it("opens at a position and returns the chosen item", async () => {
    place.innerHTML = "<button>Before</button>"
    const button = place.querySelector("button")!
    button.focus()
    const choice = openMenu(ITEMS, new MouseEvent("contextmenu", { clientX: 40, clientY: 60 }), { label: "Block" })
    await shown()
    expect([box().style.left, box().style.top]).to.deep.equal(["40px", "60px"])
    expect(box().getAttribute("aria-label")).to.equal("Block")
    const again = new MouseEvent("contextmenu", { bubbles: true, cancelable: true })
    entries()[0].dispatchEvent(again)
    expect(again.defaultPrevented, "no second menu").to.be.true
    document.dispatchEvent(new Event("scroll"))
    expect(openedMenu(), "stays open while something is scrolled").to.exist
    entries()[0].click()
    expect(document.activeElement === button, "gets the focus back at once").to.be.true
    expect(await choice).to.equal(ITEMS[0])
    expect(!!openedMenu()).to.be.false
  })

  it("stays within the window", async () => {
    openMenu(ITEMS, { x: innerWidth - 5, y: innerHeight - 5 })
    await shown()
    openedMenu()!.shadowRoot!.getAnimations().forEach(animation => animation.finish())
    const { right, bottom } = box().getBoundingClientRect()
    expect(right).to.be.at.most(document.documentElement.clientWidth)
    expect(bottom).to.be.at.most(innerHeight - 4)
  })

  it("shows one menu at a time, next to an element with its colors", async () => {
    place.innerHTML = "<div style='--formsey-background:rgb(1, 2, 3)'><button>First</button><button>Second</button></div>"
    const [first, second] = place.querySelectorAll("button")
    const choices = [openMenu(ITEMS, first)]
    await shown()
    expect(getComputedStyle(box()).backgroundColor).to.equal("rgb(1, 2, 3)")
    expect(box().getAttribute("aria-label")).to.equal("First")
    expect(parseFloat(box().style.top)).to.be.closeTo(first.getBoundingClientRect().bottom, 1)
    choices.push(openMenu(ITEMS, second))
    expect(await choices[0], "closed").to.be.undefined
    expect(openedMenu()!.anchor === second).to.be.true
    choices.push(openMenu(ITEMS, second))
    expect(await Promise.all(choices), "the same element closes it").to.deep.equal([undefined, undefined, undefined])
    expect(!!openedMenu()).to.be.false
  })

  it("keeps its events to itself", async () => {
    place.innerHTML = "<button>Menu</button>"
    const reached: string[] = [], types = ["pointerdown", "mousedown", "touchstart", "click", "dblclick", "contextmenu"]
    types.forEach(type => place.addEventListener(type, () => reached.push(type)))
    openMenu(ITEMS, place.querySelector("button")!)
    await shown()
    for (const type of types) {
      entries()[1].dispatchEvent(new MouseEvent(type, { bubbles: true, composed: true, cancelable: true }))
    }
    expect(reached, "e.g. an entry that can be dragged").to.deep.equal([])
    await later()
  })

  it("opens within the modal dialog of the event", async () => {
    place.attachShadow({ mode: "open" }).innerHTML = "<dialog><p tabindex='0'>Text</p></dialog>"
    const dialog = place.shadowRoot!.querySelector("dialog")!, text = dialog.querySelector("p")!
    dialog.showModal()
    let choice: Promise<MenuItem | undefined> | undefined
    document.addEventListener("contextmenu", e => { choice = openMenu(ITEMS, e) }, { once: true })
    text.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, composed: true, cancelable: true, clientX: 9, clientY: 9 }))
    await shown()
    expect(openedMenu()!.parentNode === dialog, "everything else is inert").to.be.true
    entries()[0].focus()
    expect(focused() === entries()[0], "can be used").to.be.true
    entries()[0].click()
    expect(await choice).to.equal(ITEMS[0])
    text.focus()
    openMenu(ITEMS, { x: 5, y: 5 })
    await shown()
    expect(openedMenu()!.parentNode === dialog, "a position without an event").to.be.true
    dialog.close()
  })

  it("stays within a window that has been turned", async () => {
    openMenu(ITEMS, { x: 10, y: 10 })
    await shown()
    openedMenu()!.point = { x: innerWidth + 200, y: innerHeight + 300 }
    window.dispatchEvent(new Event("resize"))
    openedMenu()!.shadowRoot!.getAnimations().forEach(animation => animation.finish())
    const { right, bottom, height } = box().getBoundingClientRect()
    expect(right).to.be.at.most(document.documentElement.clientWidth)
    expect(bottom).to.be.at.most(innerHeight)
    expect(height).to.be.greaterThan(50)
  })

  it("can be seen next to an element that is higher than the window", async () => {
    place.innerHTML = "<div style='position:fixed;left:0;width:50px'></div>"
    const element = place.querySelector("div")!
    const open = async (top: number, height: number) => {
      element.style.top = top + "px"
      element.style.height = height + "px"
      openMenu(ITEMS, element)
      await shown()
      openedMenu()!.shadowRoot!.getAnimations().forEach(animation => animation.finish())
      const { top: start, bottom } = box().getBoundingClientRect()
      openedMenu()!.close(false)
      return [Math.round(start), Math.round(bottom)]
    }
    const [, height] = await open(0, 0)
    expect(height).to.be.greaterThan(110)
    expect(await open(-200, innerHeight + 400)).to.deep.equal([0, height])
    expect(await open(30, innerHeight + 400), "from its start").to.deep.equal([30, 30 + height])
    expect(await open(30, innerHeight - 60), "hardly any room").to.deep.equal([30, 30 + height])
    expect(await open(110, innerHeight - 210), "scrolled in the room above it").to.deep.equal([0, 110])
    const original = Object.getOwnPropertyDescriptor(window, "innerHeight")!
    Object.defineProperty(window, "innerHeight", { value: 120, configurable: true })
    try {
      expect((await open(20, 40))[0], "does not cover a field above the keyboard of a phone").to.equal(60)
    } finally {
      Object.defineProperty(window, "innerHeight", original)
    }
  })

  it("closes when its element or something around it is removed", async () => {
    for (const shadow of [false, true]) {
      for (const removed of ["button", "section"]) {
        place.innerHTML = "<div></div>"
        const root = shadow ? place.firstElementChild!.attachShadow({ mode: "open" }) : place
        root.innerHTML = "<section><button>Menu</button></section><p></p>"
        const choice = openMenu(ITEMS, root.querySelector("button")!, { container: document.body })
        await shown()
        root.querySelector("p")!.remove()
        await Promise.resolve()
        expect(openedMenu(), "something else").to.exist
        root.querySelector(removed)!.remove()
        await Promise.resolve()
        expect(!!openedMenu(), removed + (shadow ? " in a shadow root" : "")).to.be.false
        expect(await choice).to.be.undefined
      }
    }
  })

  it("closes at a position when the user turns the wheel outside of it", async () => {
    place.innerHTML = "<button>Before</button>"
    const button = place.querySelector("button")!
    const wheel = (target: Element) => target.dispatchEvent(new WheelEvent("wheel", { bubbles: true, composed: true, deltaY: 5 }))
    button.focus()
    const choice = openMenu(ITEMS, { x: 10, y: 10 })
    await shown()
    wheel(entries()[0])
    expect(openedMenu(), "a long menu is scrolled").to.exist
    wheel(place)
    expect(!!openedMenu()).to.be.false
    expect(await choice).to.be.undefined
    expect(document.activeElement === button).to.be.true
    openMenu(ITEMS, button)
    await shown()
    wheel(place)
    expect(openedMenu(), "follows its element").to.exist
  })

  it("does not scroll the page when it gives back the focus", async () => {
    place.innerHTML = "<input aria-label='Top'><div style='height:5000px'></div>"
    const input = place.querySelector("input")!
    input.focus()
    window.scrollTo(0, 1500)
    const before = scrollY
    expect(before).to.be.greaterThan(1000)
    openMenu(ITEMS, { x: 10, y: 10 })
    await shown()
    entries()[0].click()
    expect(document.activeElement === input).to.be.true
    expect(scrollY).to.equal(before)
  })

  it("follows its element within a shadow root and closes when it is scrolled out of view or removed", async () => {
    place.attachShadow({ mode: "open" }).innerHTML = "<div style='height:100px;overflow:auto'><button style='margin:50px 0 1000px'>Menu</button></div>"
    const area = place.shadowRoot!.querySelector("div")!, button = area.querySelector("button")!
    const open = async () => { openMenu(ITEMS, button, { container: document.body }); await shown() }
    const scroll = async (top: number) => {
      area.scrollTop = top
      for (let i = 0; i < 3; i++) {
        await new Promise(resolve => requestAnimationFrame(resolve))
      }
    }
    await open()
    await scroll(20)
    expect(parseFloat(box().style.top)).to.be.closeTo(button.getBoundingClientRect().bottom, 1)
    await scroll(500)
    expect(!!openedMenu()).to.be.false
    await scroll(0)
    await open()
    button.remove()
    window.dispatchEvent(new Event("resize"))
    expect(!!openedMenu(), "does not jump into the corner").to.be.false
  })

  it("does not squeeze the text next to a long shortcut", async () => {
    openMenu([{ name: "a", text: "Copy everything", shortcut: "x".repeat(300) }, { name: "b", text: "B", shortcut: "Ctrl+Shift+Alt+Delete" }], { x: 0, y: 0 })
    await shown()
    expect(box().scrollWidth).to.be.at.most(box().clientWidth)
    expect(entries()[0].querySelector<HTMLElement>(".text")!.offsetWidth).to.be.greaterThan(100)
    const usual = entries()[1].querySelector<HTMLElement>(".shortcut")!
    expect(usual.scrollWidth, "is not cut off").to.be.at.most(usual.clientWidth)
  })

  it("can be opened for a button in a row", async () => {
    const rowActions = [{ type: "button", name: "more", text: "More" }]
    const form = await createForm([{ type: "table", mode: "readonly", name: "x", label: "X", fields: [{ type: "label", name: "a" }], items: [{ id: "1", a: "A" }], rowActions }])
    form.addEventListener("click", e => {
      if (e instanceof FieldClickEvent && e.detail.name == "x.more") {
        openMenu(ITEMS, find(form, "x").querySelector(":focus")!)
      }
    })
    const button = query(form, "x", ".row button")
    button.focus()
    button.click()
    await shown()
    expect(openedMenu()!.anchor === button).to.be.true
  })

  it("shows texts as they are", async () => {
    openMenu([{ name: "x", text: "<b>x</b>", shortcut: "<i>", tooltip: "<u>" }], { x: 0, y: 0 })
    await shown()
    expect(texts()).to.deep.equal(["<b>x</b>"])
    expect(box().querySelector("b, i, u")).to.be.null
  })
})

describe("double clicks", () => {
  afterEach(() => openedMenu()?.close(false))

  it("open a select or a menu and do not close it again", async () => {
    const form = await createForm([{ type: "select", name: "s", label: "S", options: OPTIONS }, BUTTON])
    for (const [path, isOpen] of [["s", () => !!find(form, "s").querySelector(".popup")], ["edit", () => !!openedMenu()]] as const) {
      const trigger = query(form, path, "button"), { left, top } = trigger.getBoundingClientRect()
      click(trigger, left + 5, top + 5)
      await settled(form)
      expect(isOpen(), path).to.be.true
      click(trigger, left + 5, top + 5, 2)
      await settled(form)
      expect(isOpen(), path + ", second click").to.be.true
      click(trigger, left + 5, top + 5)
      await settled(form)
      expect(isOpen(), path + ", another click").to.be.false
    }
  })

  it("do not choose what has just appeared below the pointer", async () => {
    const chosen: any[] = []
    const place = document.body.appendChild(document.createElement("div"))
    place.addEventListener("click", ({ x, y }) => openMenu(ITEMS, { x, y }).then(item => chosen.push(item)))
    click(place, 50, 50)
    await shown()
    click(entries()[0], 52, 52, 2)
    expect(openedMenu()).to.exist
    click(entries()[0], 52, 52)
    await Promise.resolve()
    expect(chosen, "a click right afterwards counts").to.deep.equal([ITEMS[0]])
    place.remove()
  })

  it("are not a quick click on something else next to it", async () => {
    const form = await createForm([{ type: "select", name: "s", label: "S", options: OPTIONS }])
    const below = document.body.appendChild(document.createElement("div"))
    let reached = 0
    below.addEventListener("click", () => reached++)
    for (const [pointerType, distance, expected] of [["mouse", 6, 1], ["mouse", 2, 0], ["touch", 20, 0], ["touch", 40, 1]] as const) {
      query(form, "s", "button").click()
      await settled(form)
      const option = query(form, "s", ".popup button")
      const options = { bubbles: true, composed: true, clientX: 50, clientY: 50 }
      option.dispatchEvent(new PointerEvent("pointerdown", { ...options, pointerType }))
      option.dispatchEvent(new MouseEvent("click", { ...options, detail: 1 }))
      await settled(form)
      reached = 0
      below.dispatchEvent(new MouseEvent("click", { ...options, clientY: 50 + distance, detail: 1 }))
      expect(reached, `${pointerType}, ${distance} px`).to.equal(expected)
      // Ends the time in which clicks are ignored
      below.dispatchEvent(new MouseEvent("click", { ...options, clientY: 500, detail: 1 }))
    }
    below.remove()
    await later()
  })

  it("are ignored without an option, which own popups may still have", () => {
    const host = document.createElement("formsey-menu") as Menu
    expect(new PopupController(host, { isOpen: () => false, popup: () => null, anchor: () => null, close: () => { }, ignoreDoubleClick: () => true })).to.exist
  })

  it("on an option do not reach what is below", async () => {
    const form = await createForm([{ type: "select", name: "s", label: "S", options: OPTIONS }, { type: "combobox", name: "c", label: "C", options: OPTIONS }, BUTTON])
    const reached: string[] = [], below = document.body.appendChild(document.createElement("div"))
    for (const type of ["mousedown", "mouseup", "click", "dblclick"]) {
      below.addEventListener(type, () => reached.push(type))
    }
    const popupOf = async (path: string) => {
      path == "c" ? press(query(form, "c", "input"), "ArrowDown") : query(form, path, "button").click()
      await settled(form)
      return path == "edit" ? box() : query(form, path, ".popup")
    }
    for (const path of ["s", "c", "edit"]) {
      const popup = await popupOf(path)
      click(popup.querySelector("button")!, 50, 50)
      await settled(form)
      expect(popup.isConnected && popup.matches(":popover-open"), path + " is open").to.be.false
      click(below, 51, 51, 2)
      expect(reached.splice(0), path).to.deep.equal([])
      click(below, 200, 51)
      expect(reached.splice(0), path + ", somewhere else").to.deep.equal(["mousedown", "mouseup", "click"])
    }
    expect(form.value).to.deep.equal({ s: "red", c: "red" })
    // The keyboard closes the popup long after the click into it
    const popup = await popupOf("s")
    popup.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true, clientX: 50, clientY: 50 }))
    await later()
    press(popup.querySelector("button")!, "Escape")
    await settled(form)
    click(below, 50, 50)
    expect(reached).to.deep.equal(["mousedown", "mouseup", "click"])
    below.remove()
  })
})
