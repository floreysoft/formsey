import { DataPage, DataQuery, FormDefinition, registerDataSource } from "@formsey/core";
import { expect } from "@open-wc/testing";
import "../index";
import type { TableField } from "../index";
import { accessible, createForm, find, press, query, record, settled, type, waitUntil } from "./helpers";
import { selectionFits } from "../records";

const NAMES = Array.from({ length: 60 }, (_, i) => ({ id: "f" + i, name: "File " + i, owner: i % 2 ? "Ada" : "Charles", day: i < 5 ? "Today" : "Earlier" }))
let queries: DataQuery[] = []

/** A server that knows 60 files. The cursor is the position of the next one. */
async function files(query: DataQuery): Promise<DataPage> {
  queries.push(query)
  const matches = NAMES.filter(file => (!query.search || file.name.includes(query.search)) && (!query.parameters?.owner || file.owner == query.parameters.owner))
  const start = Number(query.cursor || 0), end = start + query.length
  return { items: matches.slice(start, end), cursor: end < matches.length ? String(end) : undefined }
}

const FIELDS = [{ type: "label", name: "name", label: "Name" }, { type: "label", name: "owner", label: "Owner" }]
const table = (...columns: any[]) => ({ formatter: "table", columns: columns.map(column => ({ visible: true, ...column })) })
const LIST = { type: "table", mode: "readonly", selectable: true, name: "x", label: "Files", source: "files", fields: FIELDS, height: "200px", pageLength: 20 }
const rows = (list: TableField) => [...list.querySelectorAll<HTMLElement>(".row")]
const until = async (condition: () => boolean, message: string) => {
  for (let i = 0; i < 100 && !condition(); i++) {
    await new Promise(resolve => setTimeout(resolve, 10))
  }
  expect(condition(), message).to.be.true
}

describe("readonly table", () => {
  beforeEach(() => {
    queries = []
    registerDataSource("files", files)
  })

  /** The search fields are hidden behind the icon in the header. */
  const openSearch = async (form: any) => {
    query(form, "x", ".fs-search").click()
    await settled(form)
  }

  it("loads more while scrolling in its box until the end is reached", async () => {
    const form = await createForm([LIST])
    const list = find<TableField>(form, "x")
    await until(() => list.items.length == 20, "first page")
    await new Promise(resolve => setTimeout(resolve, 100))
    expect(queries.length, "only what is needed").to.equal(1)
    await accessible(form)
    const box = list.querySelector(".results")!
    for (const count of [40, 60]) {
      box.scrollTop = box.scrollHeight
      await until(() => list.items.length == count, count + " files")
    }
    box.scrollTop = box.scrollHeight
    await new Promise(resolve => setTimeout(resolve, 100))
    expect(queries.map(query => [query.cursor, query.start])).to.deep.equal([[undefined, 0], ["20", 20], ["40", 40]])
  })

  it("loads more while the page is scrolled", async () => {
    const form = await createForm([{ ...LIST, height: undefined }])
    const list = find<TableField>(form, "x")
    await until(() => list.items.length >= 20, "first page")
    await new Promise(resolve => setTimeout(resolve, 100))
    expect(list.items.length, "does not load everything").to.be.lessThan(60)
    // How fast the pages arrive depends on the computer
    for (let i = 0; i < 40 && list.items.length < 60; i++) {
      document.scrollingElement!.scrollTop = document.scrollingElement!.scrollHeight
      await new Promise(resolve => setTimeout(resolve, 50))
    }
    await until(() => list.items.length == 60, "all files")
    document.scrollingElement!.scrollTop = 0
  })

  it("fills a box that is higher than a page", async () => {
    const form = await createForm([{ ...LIST, pageLength: 2 }])
    const list = find<TableField>(form, "x")
    await until(() => list.querySelector<HTMLElement>(".rows")?.offsetHeight! > 200, "box is full")
  })

  it("selects with the mouse and the keyboard and accepts a record", async () => {
    const form = await createForm([{ ...LIST, required: true }])
    const list = find<TableField>(form, "x")
    const clicks = record(form, "click")
    expect(form.reportValidity()).to.be.false
    rows(list)[2].click()
    await settled(form)
    expect(form.value).to.deep.equal({ x: { selections: ["f2"] } })
    expect(form.reportValidity()).to.be.true
    expect(list.selectedItems).to.deep.equal([NAMES[2]])
    press(rows(list)[2], "ArrowDown")
    await settled(form)
    expect(form.value).to.deep.equal({ x: { selections: ["f3"] } })
    expect(rows(list).filter(row => row.tabIndex == 0)).to.deep.equal([rows(list)[3]])
    press(rows(list)[3], "Enter")
    rows(list)[1].dispatchEvent(new MouseEvent("dblclick", { bubbles: true }))
    expect(clicks.map(click => [click.name, click.value.id])).to.deep.equal([["x.accept", "f3"], ["x.accept", "f1"]])
    await accessible(form)
  })

  it("shows buttons and links in its columns", async () => {
    const fields = [{ type: "string", name: "name", label: "Name" }, { type: "button", name: "run", text: "Run" }, { type: "link", name: "open", text: "Open" }]
    const form = await createForm([{ type: "table", mode: "readonly", selectable: true, key: "id", name: "x", fields }], { x: { data: [{ id: 1, name: "A" }] } })
    const clicks = record(form, "click")
    query(form, "x", ".row formsey-button button").click()
    query(form, "x", ".row formsey-link button").click()
    await settled(form)
    expect(clicks.map(click => click.name)).to.deep.equal(["x.data[0].run", "x.data[0].open"])
    expect(form.value.x.selections, "does not choose the row").to.equal(undefined)
  })

  it("selects several records, also from different searches", async () => {
    const form = await createForm([{ ...LIST, multiselect: true, search: true }])
    const list = find<TableField>(form, "x")
    rows(list)[0].click()
    press(rows(list)[1], " ")
    await settled(form)
    await openSearch(form)
    await accessible(form)
    type(query(form, "x", ".filters input"), "File 42")
    press(query(form, "x", ".filters input"), "Enter")
    await until(() => list.items.length == 1, "found")
    rows(list)[0].click()
    await settled(form)
    expect(form.value).to.deep.equal({ x: { selections: ["f0", "f1", "f42"] } })
    expect(list.selectedItems.map(item => item.id)).to.deep.equal(["f0", "f1", "f42"])
    type(query(form, "x", ".filters input"), "nothing")
    await until(() => list.items.length == 0, "nothing found")
    expect(list.querySelector(".state")!.textContent).to.contain("No matches")
    await accessible(form)
  })

  it("preselects the first record, but keeps the value of the application", async () => {
    const form = await createForm([{ ...LIST, preselect: true, search: true }])
    const list = find<TableField>(form, "x")
    expect(form.value).to.deep.equal({ x: { selections: ["f0"] } })
    await openSearch(form)
    type(query(form, "x", ".filters input"), "File 3")
    await until(() => list.items[0]?.id == "f3", "found")
    await settled(form)
    expect(form.value).to.deep.equal({ x: { selections: ["f3"] } })
    const other = await createForm([{ ...LIST, preselect: true }], { x: { selections: ["f50"] } })
    expect(other.value).to.deep.equal({ x: { selections: ["f50"] } })
  })

  it("loads again and drops the selection if the parameters change", async () => {
    const definition = (owner: string) => ({ type: "form", fields: [{ ...LIST, parameters: { owner } } as any] }) as FormDefinition
    const form = await createForm(definition("Ada").fields)
    const list = find<TableField>(form, "x")
    rows(list)[0].click()
    await settled(form)
    expect(form.value).to.deep.equal({ x: { selections: ["f1"] } })
    form.definition = definition("Ada")
    await settled(form)
    expect(queries.length, "nothing has changed").to.equal(1)
    form.definition = definition("Charles")
    await settled(form)
    expect(list.items[0].id).to.equal("f0")
    expect(form.value.x.selections).to.deep.equal([])
  })

  it("ignores the answer to an older question", async () => {
    const answers: { [search: string]: (page: DataPage) => void } = {}
    const signals: AbortSignal[] = []
    registerDataSource("slow", query => {
      signals.push(query.signal)
      return new Promise(resolve => answers[query.search || ""] = resolve)
    })
    const definition = (query: string) => ({ type: "form", fields: [{ ...LIST, source: "slow", query } as any] }) as FormDefinition
    const form = await createForm(definition("a").fields)
    const list = find<TableField>(form, "x")
    expect(list.querySelector(".state")!.textContent).to.contain("Loading")
    form.definition = definition("b")
    await settled(form)
    expect(signals.map(signal => signal.aborted)).to.deep.equal([true, false])
    answers.b({ items: [NAMES[1]] })
    answers.a({ items: [NAMES[0]] })
    await settled(form)
    expect(list.items).to.deep.equal([NAMES[1]])
  })

  it("tells about errors and tries again", async () => {
    let fail = true
    registerDataSource("broken", async () => {
      if (fail) {
        throw new Error("Expected by the test")
      }
      return { items: NAMES.slice(0, 3) }
    })
    const form = await createForm([{ ...LIST, source: "broken" }])
    const list = find<TableField>(form, "x")
    await accessible(form)
    fail = false
    query(form, "x", ".failure button").click()
    await settled(form)
    expect(list.items.length).to.equal(3)
    expect(list.querySelector(".failure")).to.be.null
  })

  it("does not ask a source forever that returns the same page", async () => {
    let count = 0
    registerDataSource("stuck", async () => ({ items: NAMES.slice(0, 1 + count++ * 0), more: true }))
    const form = await createForm([{ ...LIST, source: "stuck" }])
    await waitUntil(() => count > 1, "asks for the next page")
    await new Promise(resolve => setTimeout(resolve, 150))
    expect(count).to.equal(2)
    expect(find<TableField>(form, "x").items.length).to.equal(1)
  })

  it("shows icon, badge, description, headings and buttons that depend on the record", async () => {
    const items = [
      { id: "a", icon: "Copy", title: "One", version: "v1", text: "<b>First</b>", day: "Today" },
      { id: "b", icon: "https://example.com/two.png", title: "Two", day: "Today", rowActions: { remove: false, run: { text: "Resume" } } },
      { id: "c", icon: "Copy", title: "Three", day: "Earlier", rowActions: { run: { disabled: true } } }
    ]
    const form = await createForm([{ type: "table", mode: "readonly", name: "x", label: "Timers", group: "day", items, fields: [{ type: "label", name: "title" }], layout: { xs: table({ field: "title", icon: "icon", badge: "version", description: "text" }) }, rowActions: [{ type: "button", name: "run", text: "Run" }, { type: "button", name: "remove", text: "Remove" }] }])
    const list = find<TableField>(form, "x")
    const clicks = record(form, "click")
    await accessible(form)
    expect([...list.querySelectorAll(".group")].map(group => group.textContent)).to.deep.equal(["Today", "Earlier"])
    expect(rows(list).map(row => [...row.querySelectorAll("button")].map(button => button.textContent!.trim() + (button.disabled ? " (disabled)" : "")))).to.deep.equal([["Run", "Remove"], ["Resume"], ["Run (disabled)", "Remove"]])
    expect(rows(list).map(row => row.querySelector(".icon")!.firstElementChild!.localName)).to.deep.equal(["fs-icon", "img", "fs-icon"])
    expect(rows(list)[0].querySelector(".description")!.textContent, "text, not HTML").to.equal("<b>First</b>")
    expect([...list.querySelectorAll("button")].filter(button => button.tabIndex == 0).length, "buttons of the current row").to.equal(2)
    rows(list)[1].querySelector("button")!.click()
    rows(list)[1].click()
    expect(clicks.map(click => [click.name, click.value.id])).to.deep.equal([["x.run", "b"]])
    expect(form.value?.x).to.be.undefined
  })

  it("asks the source for another order", async () => {
    const form = await createForm([{ ...LIST, layout: { xs: table({ field: "name", sortable: true }, { field: "owner" }) } }])
    const header = () => query(form, "x", "[role=columnheader]")
    expect(find(form, "x").querySelectorAll(".head button").length).to.equal(1)
    for (const direction of ["ascending", "descending"]) {
      header().querySelector("button")!.click()
      await settled(form)
      expect(header().getAttribute("aria-sort")).to.equal(direction)
    }
    expect(queries.map(({ sortedBy, sortDirection, start }) => [sortedBy, sortDirection, start])).to.deep.equal([[undefined, undefined, 0], ["name", "ascending", 0], ["name", "descending", 0]])
    await accessible(form)
  })

  it("sorts and searches its own records and displays them with their fields", async () => {
    const items = [{ id: "a", name: "Tea", price: 10, day: "2026-12-24", kind: "Hot" }, { id: "b", name: "Water", day: "2026-12-01", kind: "Cold" }, { id: "c", name: "Coffee", price: 9, day: "2026-12-02", kind: "Hot" }]
    const fields = [{ type: "label", name: "name", label: "Name" }, { type: "currencyFormat", name: "price", label: "Price", currency: "EUR", locale: "en" }, { type: "dateFormat", name: "day", label: "Day", dateStyle: "medium", locale: "en" }]
    const create = async (options = {}) => {
      const form = await createForm([{ type: "table", mode: "readonly", name: "x", label: "Drinks", items, fields, layout: { xs: table({ field: "name", searchable: true }, { field: "price", sortable: true, horizontal: "right" }, { field: "day" }) }, ...options }])
      return { form, list: find<TableField>(form, "x"), sort: async () => { query(form, "x", ".fs-sort").click(); await settled(form) } }
    }
    const { form, list, sort } = await create()
    const ids = (list: TableField) => list.items.map(item => item.id).join("")
    await accessible(form)
    expect(rows(list)[0].textContent!.replace(/\s+/g, " ")).to.contain("€10.00").and.to.contain("Dec 24, 2026")
    await sort()
    expect(ids(list), "empty values are last").to.equal("cab")
    await sort()
    expect(ids(list)).to.equal("acb")
    expect(list.querySelector(".filters"), "hidden at first").to.be.null
    await openSearch(form)
    await accessible(form)
    expect(form.querySelector("formsey-styled-form")!.shadowRoot!.activeElement).to.equal(list.querySelector(".filters input"))
    expect(list.querySelectorAll(".filters input").length, "one for the searchable column").to.equal(1)
    type(query(form, "x", ".filters input"), "cof")
    await settled(form)
    expect(ids(list)).to.equal("c")
    press(query(form, "x", ".filters input"), "Escape")
    await settled(form)
    expect(list.querySelector(".filters")).to.be.null
    expect(ids(list), "closing shows all records again").to.equal("acb")
    const grouped = await create({ group: "kind" })
    await grouped.sort()
    expect(ids(grouped.list), "groups stay together").to.equal("cab")
    expect(form.value?.x, "the records are not changed").to.be.undefined
  })

  it("has other columns if it is narrow", async () => {
    const form = await createForm([{ ...LIST, layout: { xs: table({ field: "name", description: "owner" }), s: table({ field: "name" }, { field: "owner" }) } }])
    const list = find<TableField>(form, "x")
    const headers = () => list.querySelectorAll("[role=columnheader]").length
    expect(headers()).to.equal(2)
    form.style.cssText = "display:block;width:300px"
    await until(() => headers() == 1, "narrow")
    await settled(form)
    expect(list.querySelector(".description")!.textContent).to.equal("Charles")
  })

  it("asks the source for texts in single columns", async () => {
    const form = await createForm([{ ...LIST, layout: { xs: table({ field: "name", searchable: true }, { field: "owner", searchable: true }) } }])
    await openSearch(form)
    const inputs = find(form, "x").querySelectorAll<HTMLInputElement>(".filters input")
    type(inputs[1], "Ada")
    press(inputs[1], "Enter")
    await settled(form)
    expect(queries.at(-1)!.filters).to.deep.equal({ owner: "Ada" })
  })

  it("shows one page at a time, also of a source", async () => {
    const form = await createForm([{ ...LIST, paging: "buttons", pageLength: 25 }])
    const list = find<TableField>(form, "x")
    const click = async (index: number) => {
      list.querySelectorAll<HTMLElement>(".footer button")[index].click()
      await settled(form)
    }
    const first = () => rows(list)[0].textContent!.replace(/\s+/g, " ").trim()
    expect(rows(list).length).to.equal(25)
    await click(2)
    await click(2)
    expect([first(), rows(list).length]).to.deep.equal(["File 50 Charles", 10])
    await click(1)
    expect(first()).to.equal("File 25 Ada")
    expect(queries.length, "each page is loaded once").to.equal(3)
    await accessible(form)
  })

  it("shows the records of the value and texts instead of inputs", async () => {
    const fields = [{ type: "string", name: "name", label: "Name" }, { type: "select", name: "size", label: "Size", options: [{ value: "s", label: "Small" }] }, { type: "checkbox", name: "done", label: "Done" }, { type: "password", name: "secret", label: "Secret" }, { type: "date", name: "day", label: "Day" }]
    const form = await createForm([{ type: "table", mode: "readonly", name: "x", label: "X", fields }], { x: { data: [{ name: "Ada", size: "s", done: true, secret: "abc", day: "2026-12-24" }] } })
    await accessible(form)
    const cells = [...rows(find<TableField>(form, "x"))[0].querySelectorAll<HTMLElement>(".cell")]
    expect(cells[0].textContent!.trim()).to.equal("Ada")
    expect(cells[1].textContent!.trim()).to.equal("Small")
    expect(cells[2].querySelector("[aria-label=Yes]")).to.exist
    expect(cells[3].textContent).not.to.contain("abc")
    expect(cells[4].textContent).to.contain("2026")
    expect(find(form, "x").querySelector("input")).to.be.null
  })

  it("cannot be changed if it is disabled", async () => {
    const form = await createForm([{ ...LIST, mode: undefined, disabled: true }], { x: { selections: ["f1"] } })
    rows(find<TableField>(form, "x"))[0].click()
    await settled(form)
    expect(form.value).to.deep.equal({ x: { selections: ["f1"] } })
    expect(find(form, "x").querySelector("input")).to.be.null
  })
})

describe("rules for the number of selected records", () => {
  it("compare the number", () => {
    const fitting = (rule?: boolean | string) => [0, 1, 2, 3, 4].filter(count => selectionFits(rule, count))
    expect(fitting()).to.deep.equal([0, 1, 2, 3, 4])
    expect(fitting(true)).to.deep.equal([1, 2, 3, 4])
    expect(fitting("2")).to.deep.equal([2])
    expect(fitting(">1")).to.deep.equal([2, 3, 4])
    expect(fitting("<2")).to.deep.equal([0, 1])
    expect(fitting("1-3")).to.deep.equal([1, 2, 3])
    expect(fitting("%2")).to.deep.equal([0, 2, 4])
    expect(fitting("many"), "not a rule").to.deep.equal([1, 2, 3, 4])
  })

  it("lock the buttons of a table", async () => {
    const dialog = (name: string, selection?: string) => ({ type: "dialogSection", name, selection, trigger: { text: name }, fields: [{ type: "label" }], actions: [{ name: "ok", text: "OK" }] })
    const form = await createForm([{
      type: "table", name: "t", label: "T", mode: "readonly", selectable: true, multiselect: true, items: [{ id: "a", label: "A" }, { id: "b", label: "B" }],
      actions: [{ type: "button", name: "new", text: "new" }, { type: "button", name: "two", text: "two", selection: "2" }], selections: [dialog("any"), dialog("several", ">1")]
    }])
    const usable = () => [...find(form, "t").querySelectorAll<HTMLButtonElement>(".footer button")].filter(button => !button.disabled).map(button => button.textContent!.trim())
    expect(usable()).to.deep.equal(["new"])
    form.value = { t: { selections: ["a"] } }
    await settled(form)
    expect(usable()).to.deep.equal(["any", "new"])
    form.value = { t: { selections: ["a", "b"] } }
    await settled(form)
    expect(usable()).to.deep.equal(["any", "several", "new", "two"])
    await accessible(form)
  })
})
