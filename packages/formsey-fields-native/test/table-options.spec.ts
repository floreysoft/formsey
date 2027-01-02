import { registerDataSource } from "@formsey/core";
import { expect } from "@open-wc/testing";
import "../index";
import type { TableField } from "../index";
import { accessible, createForm, find, finishAnimations, press, query, record, settled, type, waitUntil } from "./helpers";

const entries = (from: number, to: number, text = "Entry") => Array.from({ length: to - from }, (_, i) => ({ id: "e" + (from + i), name: `${text} ${from + i}` }))
const LOG = { type: "table", mode: "readonly", name: "x", label: "Log", height: "200px", fields: [{ type: "label", name: "name", label: "Name" }] }
const columns = (column: object, layout: object = {}) => ({ xs: { formatter: "table", columns: [{ field: "name", visible: true, ...column }], ...layout } })
const rows = (form: any) => [...find<TableField>(form, "x").querySelectorAll<HTMLElement>(".row")]
const box = (form: any) => query<HTMLElement>(form, "x", ".results")
const missing = (form: any) => box(form).scrollHeight - box(form).clientHeight - box(form).scrollTop
/** Scroll events and size observers belong to the next frames. */
const frames = async (form: any) => {
  await settled(form)
  for (let i = 0; i < 3; i++) {
    await new Promise(resolve => requestAnimationFrame(resolve))
  }
}
const show = async (form: any, options: object) => {
  form.definition = { type: "form", fields: [{ ...form.definition.fields[0], ...options }] }
  await frames(form)
}

describe("position of a scrolled table", () => {
  it("stays the same if the records change", async () => {
    const form = await createForm([{ ...LOG, items: entries(0, 100) }])
    box(form).scrollTop = 1000
    await frames(form)
    const element = box(form), row = rows(form)[40]
    for (const items of [entries(0, 100, "Changed"), entries(0, 120), entries(0, 80)]) {
      await show(form, { items })
      expect(box(form)).to.equal(element)
      expect(element.scrollTop).to.equal(1000)
      expect(rows(form)[40]).to.equal(row)
    }
  })

  for (const followEnd of [false, true]) {
    it(`shows the same rows if others are removed or added above them${followEnd ? ", also with followEnd" : ""}`, async () => {
      const form = await createForm([{ ...LOG, followEnd, selectable: true, selectOnFocus: false, items: entries(0, 100) }])
      await frames(form)
      box(form).scrollTop = 2000
      await frames(form)
      const row = rows(form)[60], top = () => row.getBoundingClientRect().top - box(form).getBoundingClientRect().top
      row.focus({ preventScroll: true })
      const before = top()
      expect(before, "visible").to.be.within(0, 200)
      for (const options of [{ items: entries(30, 101) }, { items: entries(10, 101) }, { actions: [{ type: "button", name: "a", text: "A" }] }]) {
        await show(form, options)
        expect(top(), Object.keys(options)[0]).to.be.closeTo(before, 1)
        expect(row.dataset.key).to.equal("e60")
        expect((row.getRootNode() as ShadowRoot).activeElement, "keeps the focus").to.equal(row)
      }
    })
  }

  it("does not follow the end by default", async () => {
    const form = await createForm([{ ...LOG, items: entries(0, 100) }])
    expect(box(form).scrollTop).to.equal(0)
    box(form).scrollTop = 100000
    await frames(form)
    await show(form, { items: entries(0, 120) })
    expect(missing(form)).to.be.greaterThan(100)
  })
})

describe("followEnd", () => {
  it("shows the end until the user scrolls up", async () => {
    const form = await createForm([{ ...LOG, followEnd: true, items: [] }])
    await show(form, { items: entries(0, 100) })
    expect(missing(form), "starts at the end").to.be.lessThan(2)
    await show(form, { items: entries(0, 101) })
    expect(missing(form), "one more").to.be.lessThan(2)
    await show(form, { items: entries(20, 121) })
    expect(missing(form), "the oldest are removed").to.be.lessThan(2)
    box(form).scrollTop = 1000
    await frames(form)
    await show(form, { items: entries(20, 140) })
    expect(box(form).scrollTop, "reading").to.equal(1000)
    box(form).scrollTop = 100000
    await frames(form)
    await show(form, { items: entries(20, 160) })
    expect(missing(form), "at the end again").to.be.lessThan(2)
    await accessible(form)
  })

  it("keeps the end visible if the box is smaller or has been hidden", async () => {
    const form = await createForm([{ ...LOG, followEnd: true, items: entries(0, 50) }])
    box(form).style.height = "100px"
    await frames(form)
    expect(missing(form)).to.be.lessThan(2)
    form.style.display = "none"
    await show(form, { items: entries(0, 80) })
    form.style.display = ""
    await frames(form)
    expect(missing(form)).to.be.lessThan(2)
  })

  it("starts when a short table becomes longer than the box, also if it has been moved", async () => {
    const form = await createForm([{ ...LOG, followEnd: true, items: entries(0, 2) }])
    const parent = form.parentElement!
    form.remove()
    parent.append(form)
    await frames(form)
    await show(form, { items: entries(0, 30) })
    expect(missing(form)).to.be.lessThan(2)
  })

  // One test for each case: they wait for many frames, and slow machines only draw one or two per second.
  // The next entry may also be faster than the scroll event
  for (const wait of [true, false]) {
    for (const pixels of [1, 3, 2]) {
      it(`lets the user scroll up slowly: ${pixels} px${wait ? "" : ", the next entry is faster than the event"}`, async () => {
        let count = 50
        const form = await createForm([{ ...LOG, followEnd: true, items: entries(0, count) }])
        await frames(form)
        const { scrollTop } = box(form)
        box(form).scrollTop = scrollTop - pixels
        if (wait) {
          await frames(form)
        }
        await show(form, { items: entries(0, ++count) })
        expect(box(form).scrollTop).to.be.closeTo(scrollTop - pixels, 0.5)
        box(form).scrollTop = 100000
        await frames(form)
        await show(form, { items: entries(0, ++count) })
        expect(missing(form), "at the end again").to.be.lessThan(2)
      })
    }
  }

  it("does not load page after page", async () => {
    let count = 0
    registerDataSource("log", async ({ start, length }) => {
      count++
      return { items: entries(start, start + length), more: start + length < 400 }
    })
    const form = await createForm([{ ...LOG, followEnd: true, source: "log", pageLength: 40 }])
    await frames(form)
    expect(box(form).scrollTop).to.equal(0)
    expect(count).to.equal(1)
  })
})

describe("selectOnFocus", () => {
  const LIST = { ...LOG, selectable: true, items: entries(0, 5) }

  it("false: the arrow keys only move the focus, choosing fires accept each time", async () => {
    const form = await createForm([{ ...LIST, selectOnFocus: false }])
    const clicks = record(form, "click"), changes = record(form, "change")
    const accepted = () => clicks.splice(0).map(click => [click.name, click.value.id])
    rows(form)[0].focus()
    press(rows(form)[0], "ArrowDown")
    press(rows(form)[1], "End")
    press(rows(form)[4], "ArrowUp")
    await settled(form)
    expect(form.querySelector("formsey-styled-form")!.shadowRoot!.activeElement).to.equal(rows(form)[3])
    expect(rows(form).map(row => row.tabIndex)).to.deep.equal([-1, -1, -1, 0, -1])
    expect(accepted()).to.deep.equal([])
    expect(form.value?.x).to.be.undefined
    press(rows(form)[3], "Enter")
    await settled(form)
    expect(form.value.x.selections).to.deep.equal(["e3"])
    press(rows(form)[3], " ")
    rows(form)[3].click()
    expect(accepted()).to.deep.equal([["x.accept", "e3"], ["x.accept", "e3"], ["x.accept", "e3"]])
    expect(changes.length, "selected once").to.equal(1)
    rows(form)[1].click()
    rows(form)[1].dispatchEvent(new MouseEvent("dblclick", { bubbles: true }))
    await settled(form)
    expect(accepted(), "not another time for the double click").to.deep.equal([["x.accept", "e1"]])
    expect(rows(form).map(row => row.getAttribute("aria-selected"))).to.deep.equal(["false", "true", "false", "false", "false"])
    await accessible(form)
  })

  it("does not change several selected rows and locked tables", async () => {
    for (const [options, selections] of [[{ multiselect: true }, ["e1"]], [{ readonly: true }, undefined], [{ disabled: true }, undefined]] as const) {
      const form = await createForm([{ ...LIST, selectOnFocus: false, ...options }])
      const clicks = record(form, "click")
      rows(form)[1].click()
      await settled(form)
      expect(form.value?.x?.selections, JSON.stringify(options)).to.deep.equal(selections)
      expect(clicks).to.deep.equal([])
    }
  })

  it("by default the arrow keys select and a click does not accept", async () => {
    const form = await createForm([LIST])
    const clicks = record(form, "click")
    rows(form)[0].click()
    press(rows(form)[0], "ArrowDown")
    await settled(form)
    expect(form.value.x.selections).to.deep.equal(["e1"])
    expect(clicks).to.deep.equal([])
  })
})

describe("colors of a table", () => {
  const THEMES = ["default", "muted", "success", "warning", "danger", "selected", undefined, { a: 1 }]
  const items = THEMES.map((level, i) => ({ id: "e" + i, name: "Entry " + i, level }))

  it("a record has the theme of its row", async () => {
    for (const mode of ["readonly", "edit"]) {
      const form = await createForm([{ ...LOG, mode, selectable: true, items, layout: columns({ description: "id" }, { rowTheme: "level" }) }], { x: { selections: ["e4"] } })
      const theme = (row: HTMLElement) => [...row.classList].filter(name => THEMES.includes(name)).sort()
      expect(rows(form).map(theme)).to.deep.equal([[], ["muted"], ["success"], ["warning"], ["danger", "selected"], [], [], []])
      const color = (index: number) => getComputedStyle(rows(form)[index]).backgroundColor
      expect(new Set([0, 2, 3, 4].map(color)).size, "different colors").to.equal(4)
      await accessible(form)
      await show(form, { layout: columns({}) })
      expect(rows(form).map(theme).flat()).to.deep.equal(["selected"])
    }
  })

  it("a red bar can be seen on a dark background", async () => {
    const form = await createForm([{ ...LOG, items, layout: columns({}, { rowTheme: "level" }) }, { type: "progress", name: "p", label: "P", theme: "danger" }], { p: 0.5 }, "native", { mode: "dark", colors: { dark: { "--formsey-color": "#e5e7eb", "--formsey-background": "#1f2226" } } } as any)
    finishAnimations(form)
    const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!
    const luminance = (color: string) => {
      context.fillStyle = color
      context.fillRect(0, 0, 1, 1)
      const [r, g, b] = [...context.getImageData(0, 0, 1, 1).data].map(value => value / 255).map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const contrast = (color: string) => (luminance(color) + 0.05) / (luminance("#1f2226") + 0.05)
    const bar = () => getComputedStyle(rows(form)[4]).boxShadow.match(/^[\w-]+\([^)]*\)/)![0]
    const progress = () => getComputedStyle(query(form, "p", ".p")).getPropertyValue("--fs-bar-color")
    expect(contrast(bar()), "row").to.be.at.least(3)
    expect(progress().toLowerCase(), "mixed in the same way").to.contain("currentcolor")
    form.style.setProperty("--formsey-confirm-color", "#ff0000")
    finishAnimations(form)
    expect(luminance(bar()), "the color of the page is not changed").to.equal(luminance("#ff0000"))
    expect(progress()).to.equal("#ff0000")
  })

  it("a row changes its theme with the record", async () => {
    const form = await createForm([{ ...LOG, items, layout: columns({}, { rowTheme: "level" }) }])
    await show(form, { items: items.map(item => ({ ...item, level: "danger" })) })
    expect(rows(form).every(row => row.classList.contains("danger"))).to.be.true
  })

  it("icons and pictures have the color of the record, which can only be a color", async () => {
    const picture = "data:image/gif;base64,R0lGODlhAQABAAAAACw="
    const colors = ["#ff0000", "red;position:fixed", "url(https://example.com/a.png)", undefined, 7]
    const people = colors.flatMap((color, i) => [{ id: "a" + i, name: "Ada", icon: "Copy", color }, { id: "b" + i, name: "Ben", icon: picture, color }])
    const form = await createForm([{ ...LOG, items: people, layout: columns({ icon: "icon", color: "color" }) }])
    const icons = [...find(form, "x").querySelectorAll<HTMLElement>(".icon")]
    expect(icons.map(icon => icon.getAttribute("style"))).to.deep.equal(["color:#ff0000", "color:#ff0000", null, null, null, null, null, null, null, null])
    expect(getComputedStyle(icons[0]).color).to.equal("rgb(255, 0, 0)")
    const outline = (icon: HTMLElement) => { const { outlineStyle, outlineColor } = getComputedStyle(icon.querySelector("img")!); return [outlineStyle, outlineColor] }
    expect(outline(icons[1])).to.deep.equal(["solid", "rgb(255, 0, 0)"])
    expect(outline(icons[3])[0]).to.equal("none")
    await accessible(form)
  })

  it("the icon of a tree item can only have a color", async () => {
    const form = await createForm([{ type: "tree", name: "x", label: "Tree", items: [{ id: "a", label: "A", icon: "Copy", color: "#ff0000" }, { id: "b", label: "B", icon: "Copy", color: "red;position:fixed" }] }])
    expect([...find(form, "x").querySelectorAll(".icon")].map(icon => icon.getAttribute("style"))).to.deep.equal(["color:#ff0000", null])
  })
})

describe("texts next to and below a cell", () => {
  const PLAN = { id: "a", name: "Ada", badge: "<b>Pro</b>", text: "Since May" }
  const below = (items: object[], column = {}) => createForm([{ ...LOG, items, layout: columns({ badge: "badge", badgePosition: "description", description: "text", ...column }) }])
  const at = (element: Element) => element.getBoundingClientRect()

  it("the badge can be in front of the description", async () => {
    const form = await below([PLAN, { ...PLAN, id: "b", text: undefined }, { ...PLAN, id: "c", badge: undefined }, { id: "d", name: "Dan" }])
    const [title, badge, description] = [".title", ".badge", ".description"].map(selector => rows(form)[0].querySelector(selector)!)
    expect(badge.textContent, "text, not HTML").to.equal("<b>Pro</b>")
    expect(at(badge).top).to.be.at.least(at(title).bottom)
    expect(at(badge).left).to.equal(at(title).left)
    expect(at(description).left).to.be.within(at(badge).right + 1, at(badge).right + 20)
    expect(Math.abs(at(description).bottom - at(badge).bottom), "the same line").to.be.lessThan(4)
    expect(rows(form).map(row => [".badge", ".description"].map(selector => row.querySelector(selector)?.textContent))).to.deep.equal([["<b>Pro</b>", "Since May"], ["<b>Pro</b>", undefined], [undefined, "Since May"], [undefined, undefined]])
    await accessible(form)
    form.definition = { type: "form", fields: [{ ...LOG, items: [PLAN], layout: columns({ badge: "badge", description: "text" }) }] } as any
    await settled(form)
    expect(rows(form)[0].querySelector(".title>.badge"), "next to the text by default").to.exist
  })

  it("a long badge is cut off, and the description comes below it", async () => {
    const form = await below([{ ...PLAN, badge: "x".repeat(400) }], { width: { selection: "minmax", value: { minWidth: 100, minWidthUnit: "px", maxWidth: 200, maxWidthUnit: "px" } } })
    const badge = rows(form)[0].querySelector<HTMLElement>(".badge")!, description = rows(form)[0].querySelector(".description")!
    expect(at(badge).right).to.be.at.most(at(rows(form)[0].querySelector(".cell")!).right)
    expect(badge.scrollWidth).to.be.greaterThan(badge.clientWidth)
    expect(badge.title).to.equal("x".repeat(400))
    expect(at(description).top).to.be.at.least(at(badge).bottom - 1)
  })

  it("appear and disappear while the user types", async () => {
    const fields = [{ type: "string", name: "a", label: "A" }]
    const form = await createForm([{ type: "table", name: "x", label: "X", fields, layout: { xs: { formatter: "table", columns: [{ field: "a", visible: true, badge: "b", description: "a" }] } } }], { x: { data: [{ a: "" }] } })
    const input = query(form, "x", ".row input"), root = input.getRootNode() as ShadowRoot
    for (const [text, badge] of [["h", undefined], ["he", "2"], ["hel", undefined], ["", undefined]] as const) {
      type(input, text)
      await settled(form)
      form.value = { x: { data: [{ a: text, b: badge }] } }
      await settled(form)
      expect(find(form, "x").querySelector(".badge")?.textContent).to.equal(badge)
      expect(find(form, "x").querySelector(".description")?.textContent?.trim()).to.equal(text || undefined)
      expect(input.isConnected && root.activeElement === input, `"${text}" keeps the focus`).to.be.true
    }
  })

  it("do not replace a button in a cell", async () => {
    const definition = (badge?: string) => ({ ...LOG, fields: [{ type: "button", name: "name", text: "Open" }], layout: columns({ badge: "b" }), items: [{ id: "a", name: "A", b: badge }] })
    const form = await createForm([definition()])
    const button = query(form, "x", ".row .text button")
    button.focus()
    for (const badge of ["new", undefined]) {
      form.definition = { type: "form", fields: [definition(badge)] } as any
      await settled(form)
      expect(find(form, "x").querySelector(".badge")?.textContent).to.equal(badge)
      expect(button.isConnected && (button.getRootNode() as ShadowRoot).activeElement === button).to.be.true
    }
  })
})

describe("wrap: lines", () => {
  const text = "One\n  two\n" + "x".repeat(400)

  it("keeps the line breaks of a label and of the cells of a table", async () => {
    const form = await createForm([
      { type: "label", name: "none", label: "Label" }, { type: "label", name: "wrap", label: "Label", wrap: "wrap" }, { type: "label", name: "lines", label: "Label", wrap: "lines" },
      ...["nowrap", "wrap", "lines"].map(wrap => ({ ...LOG, name: "t" + wrap, items: [{ id: "a", name: text }], fields: [{ type: "label", name: "name", wrap }] }))
    ], { none: text, wrap: text, lines: text })
    const style = (name: string, selector: string) => getComputedStyle(query(form, name, selector)).whiteSpace
    expect(["none", "wrap", "lines"].map(name => style(name, ".l span"))).to.deep.equal(["nowrap", "normal", "pre-wrap"])
    expect(["tnowrap", "twrap", "tlines"].map(name => style(name, ".text"))).to.deep.equal(["nowrap", "normal", "pre-wrap"])
    for (const element of [query<HTMLElement>(form, "lines", ".l span"), query<HTMLElement>(form, "tlines", ".text")]) {
      expect(element.textContent).to.equal(text)
      expect(element.scrollWidth, "nothing is cut off").to.be.at.most(element.clientWidth || element.offsetWidth)
    }
    expect(query<HTMLElement>(form, "tlines", ".text").offsetHeight).to.be.greaterThan(query<HTMLElement>(form, "twrap", ".text").offsetHeight)
    await accessible(form)
  })
})

describe("wrap of a column", () => {
  it("comes before the one of its field", async () => {
    const table = (name: string, wrap: string, field?: string) => ({ ...LOG, name, items: [{ id: "a", name: "x ".repeat(400) }], fields: [{ type: "label", name: "name", wrap: field }], layout: { xs: { formatter: "table", columns: [{ field: "name", visible: true, wrap }] } } })
    const form = await createForm([table("on", "wrap"), table("off", "nowrap", "wrap"), table("lines", "lines")])
    expect(["on", "off", "lines"].map(name => getComputedStyle(query(form, name, ".text")).whiteSpace)).to.deep.equal(["normal", "nowrap", "pre-wrap"])
  })
})

describe("long tables", () => {
  // The time depends on the computer. These are the calls that took most of it, because each of them takes longer the more rows there are
  it("do not search for something in each row", async () => {
    const search = Element.prototype.querySelectorAll
    let count = 0
    Element.prototype.querySelectorAll = function (this: Element, selectors: string) {
      count += this.classList.contains("row") ? 1 : 0
      return search.call(this, selectors)
    } as typeof search
    try {
      const form = await createForm([{ ...LOG, selectable: true, items: entries(0, 50), rowActions: [{ type: "button", name: "run", text: "Run" }] }])
      const reachable = () => rows(form).flatMap((row, i) => row.querySelector("button")!.tabIndex == 0 ? [i] : [])
      expect(reachable()).to.deep.equal([0])
      rows(form)[7].click()
      await settled(form)
      expect(reachable(), "the button of the current row").to.deep.equal([7])
      expect(count).to.equal(0)
    } finally {
      Element.prototype.querySelectorAll = search
    }
  })

  it("determine all positions before the rows start to move", async () => {
    const form = await createForm([{ ...LOG, mode: "edit", items: undefined }], { x: { data: entries(0, 10).map(({ name }) => ({ name })) } })
    const { animate, getBoundingClientRect } = Element.prototype
    const calls: string[] = []
    Element.prototype.animate = function (this: Element, ...options: any) {
      calls.push("animate")
      return (animate as any).apply(this, options)
    } as typeof animate
    Element.prototype.getBoundingClientRect = function (this: Element) {
      if (this.classList.contains("row")) {
        calls.push("position")
      }
      return getBoundingClientRect.call(this)
    }
    try {
      press(rows(form)[2].querySelector(".fs-move")!, "ArrowDown")
      await waitUntil(() => calls.length >= 20, "positions before and after")
      await settled(form)
    } finally {
      Object.assign(Element.prototype, { animate, getBoundingClientRect })
    }
    expect(form.value.x.data.slice(2, 4).map((entry: any) => entry.name)).to.deep.equal(["Entry 3", "Entry 2"])
    expect(calls.slice(0, 20).every(call => call == "position")).to.be.true
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      expect(calls.slice(20)).to.deep.equal(["animate", "animate"])
    }
  })

  it("number the rows for screen readers, also if some have been removed", async () => {
    const form = await createForm([{ ...LOG, mode: "edit", addRows: true, selectable: true, items: entries(0, 4) }], { x: { removed: ["e1"], data: [{ name: "Own" }] } })
    expect([...find(form, "x").querySelectorAll(".row .fs-check")].map(button => button.getAttribute("aria-label"))).to.deep.equal([1, 3, 4, 5].map(number => `Select row ${number}`))
  })
})
