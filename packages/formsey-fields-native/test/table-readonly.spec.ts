import { DataPage, DataQuery, FormDefinition, registerDataSource } from "@formsey/core";
import { expect } from "@open-wc/testing";
import { sendKeys } from "@web/test-runner-commands";
import "../index";
import type { TableField } from "../index";
import { accessible, createForm, find, finishAnimations, press, query, record, settled, type, waitUntil } from "./helpers";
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

describe("readonly table", () => {
  beforeEach(() => {
    queries = []
    registerDataSource("files", files)
  })

  /** The search field of a column is hidden behind the icon in front of its name. */
  const openSearch = async (form: any, index = 0) => {
    find(form, "x").querySelectorAll<HTMLElement>(".fs-search")[index].click()
    await settled(form)
  }

  it("loads more while scrolling in its box until the end is reached", async () => {
    const form = await createForm([LIST])
    const list = find<TableField>(form, "x")
    await waitUntil(() => list.items.length == 20, "first page")
    await new Promise(resolve => setTimeout(resolve, 100))
    expect(queries.length, "only what is needed").to.equal(1)
    await accessible(form)
    const box = list.querySelector(".results")!
    for (const count of [40, 60]) {
      box.scrollTop = box.scrollHeight
      await waitUntil(() => list.items.length == count, count + " files")
    }
    box.scrollTop = box.scrollHeight
    await new Promise(resolve => setTimeout(resolve, 100))
    expect(queries.map(query => [query.cursor, query.start])).to.deep.equal([[undefined, 0], ["20", 20], ["40", 40]])
  })

  it("loads more while the page is scrolled", async () => {
    const form = await createForm([{ ...LIST, height: undefined }])
    const list = find<TableField>(form, "x")
    await waitUntil(() => list.items.length >= 20, "first page")
    await new Promise(resolve => setTimeout(resolve, 100))
    expect(list.items.length, "does not load everything").to.be.lessThan(60)
    // How fast the pages arrive depends on the computer
    for (let i = 0; i < 40 && list.items.length < 60; i++) {
      document.scrollingElement!.scrollTop = document.scrollingElement!.scrollHeight
      await new Promise(resolve => setTimeout(resolve, 50))
    }
    await waitUntil(() => list.items.length == 60, "all files")
    document.scrollingElement!.scrollTop = 0
  })

  it("fills a box that is higher than a page", async () => {
    const form = await createForm([{ ...LIST, pageLength: 2 }])
    const list = find<TableField>(form, "x")
    await waitUntil(() => list.querySelector<HTMLElement>(".rows")?.offsetHeight! > 200, "box is full")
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
    await waitUntil(() => list.items.length == 1, "found")
    rows(list)[0].click()
    await settled(form)
    expect(form.value).to.deep.equal({ x: { selections: ["f0", "f1", "f42"] } })
    expect(list.selectedItems.map(item => item.id)).to.deep.equal(["f0", "f1", "f42"])
    type(query(form, "x", ".filters input"), "nothing")
    await waitUntil(() => list.items.length == 0, "nothing found")
    expect(list.querySelector(".state")!.textContent).to.contain("No matches")
    await accessible(form)
  })

  it("preselects the first record, but keeps the value of the application", async () => {
    const form = await createForm([{ ...LIST, preselect: true, search: true }])
    const list = find<TableField>(form, "x")
    expect(form.value).to.deep.equal({ x: { selections: ["f0"] } })
    await openSearch(form)
    type(query(form, "x", ".filters input"), "File 3")
    await waitUntil(() => list.items[0]?.id == "f3", "found")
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
    await waitUntil(() => headers() == 1, "narrow")
    await settled(form)
    expect(list.querySelector(".description")!.textContent).to.equal("Charles")
  })

  it("asks the source for texts in single columns", async () => {
    const form = await createForm([{ ...LIST, layout: { xs: table({ field: "name", searchable: true }, { field: "owner", searchable: true }) } }])
    await openSearch(form)
    await openSearch(form, 1)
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

describe("search fields in the header of a table", () => {
  const ITEMS = [["Invoice", "Ada", 1], ["Offer", "Ada", 20], ["Invoice", "Grace", 3]].map(([name, owner, size], i) => ({ id: "r" + i, name, owner, size }))
  const COLUMNS: any[] = [{ field: "name", sortable: true, searchable: true }, { field: "owner", sortable: true, searchable: true }, { field: "size", horizontal: "right" }]
  const definition = (columns = COLUMNS, options = {}, layout = {}) => ({
    type: "table", mode: "readonly", selectable: true, name: "x", label: "Files", items: ITEMS, fields: [...FIELDS, { type: "label", name: "size", label: "Size" }], layout: { xs: { ...table(...columns), ...layout } }, ...options
  })
  const create = async (...options: Parameters<typeof definition>) => {
    const form = await createForm([definition(...options)])
    return { form, list: find<TableField>(form, "x") }
  }
  const headers = (list: TableField) => [...list.querySelectorAll<HTMLElement>(".head .cell")]
  const key = (cell: Element) => cell.querySelector<HTMLElement>(".fs-search")!
  const field = (cell: Element) => cell.querySelector<HTMLInputElement>(".filters input")!
  const open = async (form: any, cell: Element, text = "") => {
    key(cell).click()
    await settled(form)
    finishAnimations(form)
    if (text) {
      type(field(cell), text)
      await settled(form)
    }
  }
  const ids = (list: TableField) => list.items.map(item => item.id).join(" ")
  const focused = (form: any) => form.querySelector("formsey-styled-form")!.shadowRoot!.activeElement
  const box = (element: Element) => element.getBoundingClientRect()
  const at = (list: TableField, x: number, y: number) => (list.getRootNode() as ShadowRoot).elementFromPoint(x, y)!

  it("have an icon in each searchable column only", async () => {
    const { form, list } = await create(undefined, { search: true })
    const [name, owner, size] = headers(list)
    expect([name, owner, size].map(cell => cell.querySelectorAll(".fs-search").length)).to.deep.equal([1, 1, 0])
    expect([name, owner].map(cell => key(cell).getAttribute("aria-label"))).to.deep.equal(["Search in Name", "Search in Owner"])
    expect([name, owner].map(cell => cell.getAttribute("aria-label")), "names of the columns").to.deep.equal(["Name", "Owner"])
    expect(list.querySelector(".head .tools"), "no column without buttons in the rows").to.be.null
    const buttons = await create(undefined, { rowActions: [{ type: "button", name: "run", text: "Run" }] })
    expect(headers(buttons.list).length).to.equal(4)
    expect(buttons.list.querySelector(".head .tools")!.childElementCount).to.equal(0)
    await accessible(form)
    await accessible(buttons.form)
  })

  it("lie on the names without moving anything", async () => {
    for (const change of [{}, { horizontal: "right" }, { horizontal: "center" }, { icon: "icon" }]) {
      const { form, list } = await create(COLUMNS.map(column => ({ ...column, ...change })))
      const head = list.querySelector(".head")!, name = headers(list)[0]
      const places = () => [head, ...headers(list), ...rows(list)[0].querySelectorAll(".cell")].map(box).map(({ left, width, height }) => [left, width, height])
      const before = places()
      await open(form, name)
      const label = box(name.querySelector(".fs-sort>span")!), area = box(name.querySelector(".filters")!)
      expect(key(name).getAttribute("aria-expanded")).to.equal("true")
      expect(focused(form)).to.equal(field(name))
      expect(field(name).placeholder).to.equal("Search in Name")
      expect(getComputedStyle(name.querySelector(".fs-sort")!).visibility, "the name cannot be reached").to.equal("hidden")
      expect(area.left <= label.left && area.right >= label.right, "covers the name").to.be.true
      expect(area.top >= box(head).top && area.bottom <= box(head).bottom, "within the header").to.be.true
      expect(area.right).to.be.closeTo(box(name).right, 0.5)
      expect(box(key(name)).right, "after the icon").to.be.at.most(box(field(name)).left)
      expect(places()).to.deep.equal(before)
      await accessible(form)
      key(name).click()
      await settled(form)
      expect(name.querySelector(".filters"), "a second click closes it").to.be.null
      expect(places()).to.deep.equal(before)
    }
  })

  it("leave the names in line with the cells", async () => {
    const { list } = await create([COLUMNS[0], { ...COLUMNS[1], sortable: false, horizontal: "right" }, { field: "size", searchable: true, horizontal: "center" }])
    const names = headers(list).map(cell => box(cell.querySelector(".fs-sort>span, :scope>span")!))
    const texts = [...rows(list)[0].querySelectorAll(".text")].map(box)
    expect(names[0].left, "left").to.be.closeTo(texts[0].left, 0.5)
    expect(names[1].right, "right").to.be.closeTo(texts[1].right, 0.5)
    expect(names[2].left + names[2].width / 2, "center").to.be.closeTo(texts[2].left + texts[2].width / 2, 0.5)
    const { list: icons } = await create([{ ...COLUMNS[0], icon: "icon" }])
    expect(box(icons.querySelector(".fs-sort")!).left, "after the icon").to.be.closeTo(box(icons.querySelector(".row .text")!).left, 2.5)
  })

  it("are combined, and each one is closed on its own", async () => {
    const { form, list } = await create()
    const [name, owner] = headers(list)
    await open(form, name, "inv")
    await open(form, owner, "ada")
    expect(ids(list)).to.equal("r0")
    expect(list.querySelectorAll(".filters").length).to.equal(2)
    press(field(owner), "Escape")
    await settled(form)
    expect(ids(list), "the other one is still there").to.equal("r0 r2")
    expect(field(name).value).to.equal("inv")
    expect(focused(form)).to.equal(key(owner))
    await open(form, owner)
    expect(field(owner).value, "starts again without a text").to.equal("")
    type(field(owner), "grace")
    await settled(form)
    expect(ids(list)).to.equal("r2")
    const close = name.querySelector<HTMLElement>(".fs-close")!
    expect(close.getAttribute("aria-label")).to.equal("Close search")
    close.click()
    await settled(form)
    expect(ids(list)).to.equal("r2")
    expect(name.querySelector(".filters")).to.be.null
    expect(field(owner).value).to.equal("grace")
    expect(focused(form)).to.equal(key(name))
    key(owner).click()
    await settled(form)
    expect(ids(list)).to.equal("r0 r1 r2")
  })

  it("wait for the source on their own", async () => {
    const queries: DataQuery[] = []
    const source = async (query: DataQuery) => {
      queries.push(query)
      return { items: [] }
    }
    const { form, list } = await create(undefined, { items: undefined, source, pageLength: 20 })
    const [name, owner] = headers(list)
    await open(form, name)
    await open(form, owner)
    field(name).value = "x"
    field(name).dispatchEvent(new Event("input", { bubbles: true, composed: true }))
    expect(queries.length, "waits for the next letter").to.equal(1)
    press(field(owner), "Escape")
    await waitUntil(() => queries.at(-1)!.filters?.name == "x", "asked although the other one has been closed")
    press(field(name), "Escape")
    await waitUntil(() => queries.at(-1)!.filters === undefined, "without the text")
  })

  it("are left with the arrow keys and neither submit the form nor close a dialog", async () => {
    const form = await createForm([{ type: "dialogSection", name: "d", trigger: { type: "button", text: "Open" }, fields: [definition()] }])
    find(form, "d").querySelector<HTMLElement>("button")!.click()
    await settled(form)
    const list = find<TableField>(form, "d.x"), submits = record(form, "submit")
    const shown = () => form.findField("d.x") && box(list).height > 0
    const [name] = headers(list)
    await open(form, name)
    await sendKeys({ type: "inv" })
    await sendKeys({ press: "Enter" })
    await settled(form)
    expect(ids(list)).to.equal("r0 r2")
    expect(submits.length).to.equal(0)
    await sendKeys({ press: "ArrowDown" })
    expect(focused(form)).to.equal(rows(list)[0])
    await sendKeys({ press: "ArrowUp" })
    expect(focused(form)).to.equal(field(name))
    await sendKeys({ press: "Escape" })
    await settled(form)
    expect(name.querySelector(".filters")).to.be.null
    expect(focused(form)).to.equal(key(name))
    expect(shown(), "the dialog is still open").to.be.true
    await sendKeys({ press: "Escape" })
    await waitUntil(() => !shown(), "the next one closes it")
  })

  it("search all columns if none is searchable", async () => {
    const plain = COLUMNS.map(({ field }) => ({ field }))
    const fields = [{ type: "label", name: "name" }, { type: "label", name: "owner", label: "Owner" }, { type: "label", name: "size", label: "Size" }]
    const { form, list } = await create(plain, { search: true, fields, query: "ada" })
    expect(list.querySelectorAll(".fs-search").length).to.equal(1)
    const owner = headers(list)[1]
    expect(key(owner).getAttribute("aria-label"), "in the first column with a name").to.equal("Search")
    expect(ids(list)).to.equal("r0 r1")
    await open(form, owner)
    expect(field(owner).value, "the text of the definition").to.equal("ada")
    type(field(owner), "3")
    await settled(form)
    expect(ids(list)).to.equal("r2")
    press(field(owner), "Escape")
    await settled(form)
    expect(ids(list), "the text of the definition again").to.equal("r0 r1")
  })

  it("have the whole line if there are no names", async () => {
    const fields = COLUMNS.map(({ field }) => ({ type: "label", name: field }))
    for (const [options, layout] of [[{}, {}], [{ multiselect: true }, {}], [{ multiselect: true }, { fixedColumns: 1 }], [{ rowActions: [{ type: "button", name: "run", text: "Run" }] }, { fixedColumns: 3 }]]) {
      const { form, list } = await create(COLUMNS.map(({ field }) => ({ field })), { search: true, fields, ...options }, layout)
      const head = box(list.querySelector(".head")!), cell = key(list).closest(".cell")!
      expect(list.querySelectorAll(".fs-search").length).to.equal(1)
      expect(headers(list).every(cell => box(cell).top >= head.top && box(cell).bottom <= head.bottom), "a single line").to.be.true
      await open(form, cell, "3")
      expect(ids(list)).to.equal("r2")
      const last = headers(list).at(-1)!
      expect(box("rowActions" in options ? last : "fixedColumns" in layout ? last : cell).right).to.be.closeTo(head.right, 0.5)
      await accessible(form)
    }
  })

  it("leave the names to sort by", async () => {
    const { form, list } = await create()
    const [name] = headers(list)
    const sort = name.querySelector<HTMLElement>(".fs-sort")!
    sort.click()
    await settled(form)
    expect(ids(list)).to.equal("r0 r2 r1")
    expect(name.getAttribute("aria-sort")).to.equal("ascending")
    await open(form, name, "inv")
    expect(ids(list)).to.equal("r0 r2")
    press(field(name), "Escape")
    await settled(form)
    expect(getComputedStyle(sort).visibility).to.equal("visible")
    const { left, top, width, height } = box(sort)
    expect((list.getRootNode() as ShadowRoot).elementFromPoint(left + width / 2, top + height / 2)!.closest(".fs-sort"), "nothing lies on it").to.equal(sort)
    sort.click()
    await settled(form)
    expect(ids(list)).to.equal("r1 r0 r2")
  })

  it("are wide enough in narrow columns and stay within the table", async () => {
    const width = { selection: "minmax", value: { minWidth: 60, minWidthUnit: "px", maxWidth: 60, maxWidthUnit: "px" } }
    for (const horizontal of [undefined, "center", "right"]) {
      const { form, list } = await create([COLUMNS[0], { ...COLUMNS[1], width, horizontal }, { field: "size", searchable: true, width, horizontal }])
      const results = list.querySelector<HTMLElement>(".results")!, scrolled = results.scrollWidth
      for (const cell of headers(list).slice(1)) {
        await open(form, cell)
        const area = box(cell.querySelector(".filters")!)
        expect(box(field(cell)).width, "usable").to.be.greaterThan(80)
        expect(area.right, "within the table").to.be.at.most(box(results).right)
        expect(box(key(cell)).right, "the icon goes along").to.be.at.most(box(field(cell)).left)
        expect(results.scrollWidth).to.equal(scrolled)
        press(field(cell), "Escape")
        await settled(form)
      }
    }
  })

  it("follow the width of the table and do not end below columns that stay visible", async () => {
    const width = { selection: "minmax", value: { minWidth: 200, minWidthUnit: "px" } }
    const { form, list } = await create(COLUMNS.map(column => ({ ...column, searchable: true, width })), {}, { fixedColumns: 1 })
    const [name, , size] = headers(list)
    await open(form, name)
    form.style.cssText = "display:block;width:330px"
    const results = list.querySelector<HTMLElement>(".results")!, fixed = list.querySelector(".head .fixed")!
    await waitUntil(() => results.scrollWidth > results.clientWidth, "narrow")
    await settled(form)
    const area = (cell: Element) => box(cell.querySelector(".filters")!)
    expect(area(name).right).to.be.at.most(box(results).right)
    await open(form, size)
    expect(area(size).right, "scrolled so that the button to close it is visible").to.be.at.most(box(results).right + 0.5)
    expect(box(key(size)).left).to.be.at.least(box(fixed).right - 3)
  })

  it("open over their own column in a table that is scrolled", async () => {
    const width = { selection: "minmax", value: { minWidth: 200, minWidthUnit: "px" } }
    const columns = [...COLUMNS, { field: "id" }].map(column => ({ ...column, horizontal: undefined, searchable: true, width }))
    const fields = [...FIELDS, { type: "label", name: "size", label: "Size" }, { type: "label", name: "id", label: "Key" }]
    for (const fixedColumns of [undefined, 1]) {
      const { form, list } = await create(columns, { fields }, { fixedColumns })
      form.style.cssText = "display:block;width:420px"
      await settled(form)
      const results = list.querySelector<HTMLElement>(".results")!, [, , size, last] = headers(list)
      results.scrollLeft = results.scrollWidth
      expect(results.scrollLeft).to.be.greaterThan(200)
      await open(form, last)
      const area = box(last.querySelector(".filters")!)
      expect(area.left, "starts where its column does").to.be.closeTo(box(last).left, 1)
      expect(area.right).to.be.closeTo(box(last).right, 1)
      press(field(last), "Escape")
      await settled(form)
      // With the keyboard the icon can be reached although it is not visible
      results.scrollLeft = 300
      await open(form, size)
      const start = fixedColumns ? box(list.querySelector(".head .fixed")!).right : box(results).left
      expect(box(key(size)).left, "scrolled into view").to.be.at.least(start - 0.5)
      expect(box(size.querySelector(".filters")!).right).to.be.at.most(box(results).right + 0.5)
    }
  })

  it("disappear below the columns that stay visible", async () => {
    const width = { selection: "minmax", value: { minWidth: 180, minWidthUnit: "px" } }
    const { form, list } = await create(COLUMNS.map(column => ({ ...column, searchable: true, width })), { multiselect: true }, { fixedColumns: 1 })
    form.style.cssText = "display:block;width:420px"
    await settled(form)
    const owner = headers(list)[2], fixed = list.querySelector(".head .fixed")!
    await open(form, owner)
    list.querySelector(".results")!.scrollLeft = 80
    const { right, top, height } = box(fixed)
    expect(box(owner.querySelector(".filters")!).left, "scrolled").to.be.lessThan(right - 30)
    for (const distance of [5, 25]) {
      expect(fixed.contains(at(list, right - distance, top + height / 2)), "nothing lies on it").to.be.true
    }
  })

  it("can be opened if the name has no room", async () => {
    const width = { selection: "minmax", value: { minWidth: 40, minWidthUnit: "px", maxWidth: 40, maxWidthUnit: "px" } }
    const fields = [{ type: "label", name: "name", label: "Averylongnameofacolumnthathastobecutsomewhere because it does not fit" }, { type: "label", name: "owner", label: "Owner" }]
    for (const sortable of [true, false]) {
      for (const horizontal of [undefined, "center", "right"]) {
        for (const narrow of [{}, { width }]) {
          const { form, list } = await create(["name", "owner"].map(field => ({ field, searchable: true, sortable, horizontal, ...narrow })), { fields })
          form.style.cssText = "display:block;width:420px"
          await settled(form)
          list.scrollIntoView()
          for (const cell of headers(list)) {
            const { left, right, top, height } = box(key(cell))
            for (const x of [left + 4, (left + right) / 2, right - 4]) {
              expect(key(cell).contains(at(list, x, top + height / 2)), "nothing lies on the icon").to.be.true
            }
          }
          const [cell] = headers(list), name = box(cell.querySelector(".fs-sort, :scope>span")!)
          expect(name.left, "after the icon").to.be.at.least(box(key(cell)).right - 0.5)
          expect(name.right, "ends with its column").to.be.at.most(box(cell).right + 0.5)
        }
      }
    }
  })

  it("do not move if something in the header has the focus or is sorted", async () => {
    const { form, list } = await create(undefined, { multiselect: true })
    const places = () => [list.querySelector(".head")!, ...headers(list)].map(box).map(({ left, width, height }) => [left, width, height])
    const before = places()
    for (const button of list.querySelectorAll<HTMLElement>(".head button")) {
      button.focus()
      expect(places(), button.className).to.deep.equal(before)
    }
    list.querySelector<HTMLElement>(".fs-sort")!.click()
    await settled(form)
    expect(places()).to.deep.equal(before)
  })

  it("open to the left if the page is read from right to left", async () => {
    const width = { selection: "minmax", value: { minWidth: 60, minWidthUnit: "px", maxWidth: 60, maxWidthUnit: "px" } }
    document.documentElement.dir = "rtl"
    try {
      const { form, list } = await create([COLUMNS[0], COLUMNS[1], { field: "size", searchable: true, width }])
      const head = box(list.querySelector(".head")!)
      const name = (cell: Element) => box(cell.querySelector(".fs-sort>span, :scope>span")!)
      expect(name(headers(list)[0]).right, "in line with the cells").to.be.closeTo(box(rows(list)[0].querySelector(".text")!).right, 0.5)
      for (const cell of headers(list)) {
        const { left, right, top, height } = box(key(cell))
        expect(key(cell).contains(at(list, (left + right) / 2, top + height / 2)), "nothing lies on the icon").to.be.true
        expect(left, "in front of the name").to.be.at.least(name(cell).right - 0.5)
        await open(form, cell)
        const area = box(cell.querySelector(".filters")!)
        expect(box(field(cell)).width, "usable").to.be.greaterThan(80)
        expect(box(key(cell)).left, "the icon goes along").to.be.at.least(box(field(cell)).right)
        expect(area.left, "within the table").to.be.at.least(head.left - 0.5)
        expect(area.right).to.be.at.most(head.right + 0.5)
        press(field(cell), "Escape")
        await settled(form)
      }
    } finally {
      document.documentElement.removeAttribute("dir")
    }
  })

  it("disappear together with their column", async () => {
    const { form, list } = await create()
    await open(form, headers(list)[1], "grace")
    expect(ids(list)).to.equal("r2")
    form.definition = { type: "form", fields: [definition([COLUMNS[0]])] } as any
    await settled(form)
    expect(ids(list), "the text does not hide records anymore").to.equal("r0 r1 r2")
  })
})
