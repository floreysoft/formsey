import { DataPage, DataQuery, FormDefinition, registerDataSource } from "@formsey/core";
import { expect } from "@open-wc/testing";
import "../index";
import type { ResultListField } from "../index";
import { accessible, createForm, find, press, query, record, settled, type } from "./helpers";

const NAMES = Array.from({ length: 60 }, (_, i) => ({ id: "f" + i, name: "File " + i, owner: i % 2 ? "Ada" : "Charles", day: i < 5 ? "Today" : "Earlier" }))
let queries: DataQuery[] = []

/** A server that knows 60 files. The cursor is the position of the next one. */
async function files(query: DataQuery): Promise<DataPage> {
  queries.push(query)
  const matches = NAMES.filter(file => (!query.search || file.name.includes(query.search)) && (!query.parameters?.owner || file.owner == query.parameters.owner))
  const start = Number(query.cursor || 0), end = start + query.length
  return { items: matches.slice(start, end), cursor: end < matches.length ? String(end) : undefined }
}

const COLUMNS = [{ field: "name", label: "Name" }, { field: "owner", label: "Owner", minWidth: 200 }]
const LIST = { type: "resultList", name: "x", label: "Files", source: "files", columns: COLUMNS, height: "200px", pageLength: 20 }
const rows = (list: ResultListField) => [...list.querySelectorAll<HTMLElement>(".row")]
const until = async (condition: () => boolean, message: string) => {
  for (let i = 0; i < 100 && !condition(); i++) {
    await new Promise(resolve => setTimeout(resolve, 10))
  }
  expect(condition(), message).to.be.true
}

describe("resultList", () => {
  beforeEach(() => {
    queries = []
    registerDataSource("files", files)
  })

  it("loads more while scrolling in its box until the end is reached", async () => {
    const form = await createForm([LIST])
    const list = find<ResultListField>(form, "x")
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
    const list = find<ResultListField>(form, "x")
    await until(() => list.items.length >= 20, "first page")
    await new Promise(resolve => setTimeout(resolve, 100))
    expect(list.items.length, "does not load everything").to.be.lessThan(60)
    for (let i = 0; i < 5; i++) {
      document.scrollingElement!.scrollTop = document.scrollingElement!.scrollHeight
      await new Promise(resolve => setTimeout(resolve, 50))
    }
    await until(() => list.items.length == 60, "all files")
    document.scrollingElement!.scrollTop = 0
  })

  it("fills a box that is higher than a page", async () => {
    const form = await createForm([{ ...LIST, pageLength: 2 }])
    const list = find<ResultListField>(form, "x")
    await until(() => list.querySelector<HTMLElement>(".rows")?.offsetHeight! > 200, "box is full")
  })

  it("selects with the mouse and the keyboard and accepts a record", async () => {
    const form = await createForm([{ ...LIST, required: true }])
    const list = find<ResultListField>(form, "x")
    const clicks = record(form, "click")
    expect(form.reportValidity()).to.be.false
    rows(list)[2].click()
    await settled(form)
    expect(form.value).to.deep.equal({ x: "f2" })
    expect(form.reportValidity()).to.be.true
    expect(list.selectedItems).to.deep.equal([NAMES[2]])
    press(rows(list)[2], "ArrowDown")
    await settled(form)
    expect(form.value).to.deep.equal({ x: "f3" })
    expect(rows(list).filter(row => row.tabIndex == 0)).to.deep.equal([rows(list)[3]])
    press(rows(list)[3], "Enter")
    rows(list)[1].dispatchEvent(new MouseEvent("dblclick", { bubbles: true }))
    expect(clicks.map(click => [click.name, click.value.id])).to.deep.equal([["x.accept", "f3"], ["x.accept", "f1"]])
    await accessible(form)
  })

  it("selects several records, also from different searches", async () => {
    const form = await createForm([{ ...LIST, multiselect: true, search: true }])
    const list = find<ResultListField>(form, "x")
    rows(list)[0].click()
    press(rows(list)[1], " ")
    await settled(form)
    await accessible(form)
    type(query(form, "x", ".search input"), "File 42")
    press(query(form, "x", ".search input"), "Enter")
    await until(() => list.items.length == 1, "found")
    rows(list)[0].click()
    await settled(form)
    expect(form.value).to.deep.equal({ x: ["f0", "f1", "f42"] })
    expect(list.selectedItems.map(item => item.id)).to.deep.equal(["f0", "f1", "f42"])
    type(query(form, "x", ".search input"), "nothing")
    await until(() => list.items.length == 0, "nothing found")
    expect(list.querySelector(".state")!.textContent).to.contain("No matches")
    await accessible(form)
  })

  it("preselects the first record, but keeps the value of the application", async () => {
    const form = await createForm([{ ...LIST, preselect: true, search: true }])
    const list = find<ResultListField>(form, "x")
    expect(form.value).to.deep.equal({ x: "f0" })
    type(query(form, "x", ".search input"), "File 3")
    await until(() => list.items[0]?.id == "f3", "found")
    await settled(form)
    expect(form.value).to.deep.equal({ x: "f3" })
    const other = await createForm([{ ...LIST, preselect: true }], { x: "f50" })
    expect(other.value).to.deep.equal({ x: "f50" })
  })

  it("loads again and drops the selection if the parameters change", async () => {
    const definition = (owner: string) => ({ type: "form", fields: [{ ...LIST, parameters: { owner } } as any] }) as FormDefinition
    const form = await createForm(definition("Ada").fields)
    const list = find<ResultListField>(form, "x")
    rows(list)[0].click()
    await settled(form)
    expect(form.value).to.deep.equal({ x: "f1" })
    form.definition = definition("Ada")
    await settled(form)
    expect(queries.length, "nothing has changed").to.equal(1)
    form.definition = definition("Charles")
    await settled(form)
    expect(list.items[0].id).to.equal("f0")
    expect(form.value.x).to.be.undefined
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
    const list = find<ResultListField>(form, "x")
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
    const list = find<ResultListField>(form, "x")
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
    await new Promise(resolve => setTimeout(resolve, 150))
    expect(count).to.equal(2)
    expect(find<ResultListField>(form, "x").items.length).to.equal(1)
  })

  it("shows icon, badge, description, headings and buttons that depend on the record", async () => {
    const items = [
      { id: "a", icon: "Copy", title: "One", version: "v1", text: "<b>First</b>", day: "Today" },
      { id: "b", icon: "Copy", title: "Two", day: "Today", actions: { remove: false, run: { text: "Resume" } } },
      { id: "c", icon: "Copy", title: "Three", day: "Earlier", actions: { run: { disabled: true } } }
    ]
    const form = await createForm([{ type: "resultList", name: "x", label: "Timers", selectable: false, group: "day", items, columns: [{ field: "icon", type: "icon" }, { field: "title", badge: "version", description: "text" }], actions: [{ type: "button", name: "run", text: "Run" }, { type: "button", name: "remove", text: "Remove" }] }])
    const list = find<ResultListField>(form, "x")
    const clicks = record(form, "click")
    await accessible(form)
    expect([...list.querySelectorAll(".group")].map(group => group.textContent)).to.deep.equal(["Today", "Earlier"])
    expect(rows(list).map(row => [...row.querySelectorAll("button")].map(button => button.textContent!.trim() + (button.disabled ? " (disabled)" : "")))).to.deep.equal([["Run", "Remove"], ["Resume"], ["Run (disabled)", "Remove"]])
    expect(rows(list)[0].querySelector(".description")!.textContent, "text, not HTML").to.equal("<b>First</b>")
    expect([...list.querySelectorAll("button")].filter(button => button.tabIndex == 0).length, "buttons of the current row").to.equal(2)
    rows(list)[1].querySelector("button")!.click()
    rows(list)[1].click()
    expect(clicks.map(click => [click.name, click.value.id])).to.deep.equal([["x.run", "b"]])
    expect(form.value?.x).to.be.undefined
  })

  it("hides columns if there is no room", async () => {
    const form = await createForm([{ ...LIST, columns: [COLUMNS[0], { ...COLUMNS[1], minWidth: 400 }] }])
    const list = find<ResultListField>(form, "x")
    const headers = () => list.querySelectorAll("[role=columnheader]").length
    expect(headers()).to.equal(2)
    form.style.cssText = "display:block;width:300px"
    await until(() => headers() == 1, "narrow")
  })
})
