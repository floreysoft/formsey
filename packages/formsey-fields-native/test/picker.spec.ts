import { type DataQuery, registerDataSource } from "@formsey/core";
import { expect } from "@open-wc/testing";
import "../index";
import type { PickerField } from "../index";
import { accessible, createForm, find, press, record, settled, waitUntil } from "./helpers";

let queries: DataQuery[] = []

/** 20 files in each folder. */
const file = (id: string) => ({ id, name: "File " + id, icon: "Checkmark" })
registerDataSource("picker-files", async query => {
  queries.push(query)
  const { keys, parameters, start, length } = query
  if (keys) {
    return { items: keys.filter(key => key != "gone").map(key => file(String(key))) }
  }
  const items = Array.from({ length: 20 }, (_, i) => file(`${parameters?.folder ?? "all"}-${i}`)).slice(start, start + length)
  return { items, more: start + length < 20 }
})

const FILE = { type: "picker", name: "x", label: "File", source: "picker-files", fields: [{ type: "label", name: "name", label: "Name" }] }
const FOLDERS = { items: [{ id: "top", label: "Drives", selectable: false, open: true, children: [{ id: "a", label: "A" }, { id: "b", label: "B" }] }] }

describe("picker", () => {
  beforeEach(() => queries = [])

  const dialog = (form: any) => find(form, "x").querySelector("dialog")!
  const isOpen = (form: any) => !!dialog(form)
  const rows = (form: any) => [...dialog(form).querySelectorAll<HTMLElement>(".row")]
  const button = (form: any, text: string) => [...dialog(form).querySelectorAll<HTMLButtonElement>("footer button")].find(button => button.textContent!.trim() == text)!
  const shown = (form: any) => [...find(form, "x").querySelectorAll(".picked .name")].map(name => name.textContent!.trim())
  const open = async (form: any) => {
    const choose = find(form, "x").querySelector<HTMLElement>(".choose")!
    choose.focus()
    choose.click()
    await settled(form)
    await waitUntil(() => rows(form).length > 0)
    await settled(form)
  }

  it("picks a record in a dialog and shows its name", async () => {
    const form = await createForm([{ ...FILE, folders: FOLDERS }])
    const changes = record(form, "change")
    expect(isOpen(form)).to.be.false
    await open(form)
    await accessible(form)
    expect(queries.map(({ parameters }) => parameters), "only asks for the first folder").to.deep.equal([{ folder: "a" }])
    expect(rows(form)[0].getAttribute("aria-selected"), "the first one is selected").to.equal("true")
    rows(form)[2].click()
    await settled(form)
    expect(form.value?.x, "not picked yet").to.be.undefined
    expect(changes.length).to.equal(0)
    button(form, "Select").click()
    await settled(form)
    expect(form.value).to.deep.equal({ x: "a-2" })
    expect(changes.length).to.equal(1)
    expect(isOpen(form)).to.be.false
    expect(shown(form)).to.deep.equal(["File a-2"])
    expect(queries.length, "the name is known already").to.equal(1)
    await accessible(form)
  })

  it("shows the records of the selected folder", async () => {
    const form = await createForm([{ ...FILE, parameters: { kind: "pdf" }, folders: FOLDERS }])
    await open(form)
    dialog(form).querySelectorAll<HTMLElement>(".node")[2].click()
    await waitUntil(() => rows(form)[0]?.textContent!.includes("b-0"))
    await settled(form)
    expect(queries.at(-1)!.parameters).to.deep.equal({ kind: "pdf", folder: "b" })
    rows(form)[1].dispatchEvent(new MouseEvent("dblclick", { bubbles: true, composed: true }))
    await settled(form)
    expect(form.value, "a double click picks at once").to.deep.equal({ x: "b-1" })
    expect(isOpen(form)).to.be.false
  })

  it("arranges the dialog with a layout and keeps the state when the size changes", async () => {
    const left = (form: any, selector: string) => dialog(form).querySelector(selector)!.getBoundingClientRect().left
    const form = await createForm([{ ...FILE, folders: FOLDERS, width: "700px" }])
    await open(form)
    expect(left(form, ".tree")).to.be.lessThan(left(form, ".results"))
    expect(dialog(form).querySelectorAll(".fdv").length).to.equal(1)
    const row = rows(form)[0]
    dialog(form).querySelector<HTMLElement>(".dialog")!.style.width = "400px"
    await settled(form)
    await waitUntil(() => left(form, ".tree") == left(form, ".results"), "on top of each other")
    expect(dialog(form).querySelectorAll(".fdv").length).to.equal(0)
    expect(rows(form)[0] === row, "nothing is loaded again").to.be.true
    expect(queries.length).to.equal(1)
    button(form, "Cancel").click()
    form.definition = { type: "form", fields: [{ ...FILE, folders: FOLDERS, width: "700px", dialogLayout: { xs: { formatter: "areas", columns: [2, 1], areas: ["records folder"], resizable: true } } }] } as any
    await settled(form)
    await open(form)
    expect(left(form, ".tree"), "the other way round").to.be.greaterThan(left(form, ".results"))
    await accessible(form)
  })

  it("does not change anything if it is cancelled", async () => {
    const form = await createForm([{ ...FILE, folders: FOLDERS }], { x: "a-5" })
    await open(form)
    expect(dialog(form).querySelector(".row.selected")!.textContent, "starts with the value").to.contain("a-5")
    rows(form)[0].click()
    await settled(form)
    button(form, "Cancel").click()
    await settled(form)
    expect(form.value).to.deep.equal({ x: "a-5" })
    await open(form)
    expect(dialog(form).querySelector(".row.selected")!.textContent).to.contain("a-5")
  })

  it("asks the source for the names of stored keys", async () => {
    const form = await createForm([{ ...FILE, multiselect: true, parameters: { kind: "pdf" } }], { x: ["a-1", "gone"] })
    await settled(form)
    expect(queries.map(({ keys, parameters }) => ({ keys, parameters }))).to.deep.equal([{ keys: ["a-1", "gone"], parameters: { kind: "pdf" } }])
    expect(shown(form), "the key stands for a record that is gone").to.deep.equal(["File a-1", "gone"])
    form.value = { x: ["a-1", "a-7"] }
    await settled(form)
    expect(queries.length).to.equal(2)
    expect(queries[1].keys, "only for new ones").to.deep.equal(["a-7"])
    expect(shown(form)).to.deep.equal(["File a-1", "File a-7"])
  })

  it("picks several records and removes them", async () => {
    const form = await createForm([{ ...FILE, multiselect: true, required: true, folders: FOLDERS }])
    await open(form)
    expect(button(form, "Select").disabled, "nothing is selected").to.be.true
    rows(form)[0].click()
    await settled(form)
    rows(form)[3].click()
    await settled(form)
    button(form, "Select").click()
    await settled(form)
    expect(form.value).to.deep.equal({ x: ["a-0", "a-3"] })
    await accessible(form)
    for (let i = 0; i < 2; i++) {
      find(form, "x").querySelector<HTMLElement>(".remove")!.click()
      await settled(form)
    }
    expect(form.value).to.deep.equal({ x: [] })
    expect(form.reportValidity()).to.be.false
  })

  it("keeps what has been selected in other folders", async () => {
    const form = await createForm([{ ...FILE, multiselect: true, folders: FOLDERS }])
    await open(form)
    rows(form)[0].click()
    await settled(form)
    dialog(form).querySelectorAll<HTMLElement>(".node")[2].click()
    await waitUntil(() => rows(form)[0]?.textContent!.includes("b-0"))
    await settled(form)
    rows(form)[1].click()
    await settled(form)
    button(form, "Select").click()
    await settled(form)
    expect(form.value).to.deep.equal({ x: ["a-0", "b-1"] })
    expect(shown(form)).to.deep.equal(["File a-0", "File b-1"])
  })

  it("has additional buttons that keep the dialog open", async () => {
    const form = await createForm([{ ...FILE, multiselect: true, folders: FOLDERS, actions: [{ name: "create", text: "Create" }, { name: "configure", text: "Configure", selection: true }] }])
    const clicks = record(form, "click")
    await open(form)
    expect([button(form, "Create").disabled, button(form, "Configure").disabled]).to.deep.equal([false, true])
    rows(form)[1].click()
    await settled(form)
    button(form, "Configure").click()
    await settled(form)
    expect(clicks.map(({ name, value }) => [name, value.folder.id, value.items.map((item: any) => item.id)])).to.deep.equal([["x.configure", "a", ["a-1"]]])
    expect(dialog(form).open).to.be.true
    find<PickerField>(form, "x").reload()
    await settled(form)
    expect(queries.length).to.equal(2)
    find<PickerField>(form, "x").pick({ id: "new", name: "A new one" })
    await settled(form)
    expect(form.value).to.deep.equal({ x: ["new"] })
    expect(shown(form)).to.deep.equal(["A new one"])
    expect(isOpen(form)).to.be.false
  })

  it("forgets the record if it belongs to something else", async () => {
    const form = await createForm([{ ...FILE, parameters: { drive: 1 } }], { x: "a-1" })
    form.definition = { type: "form", fields: [{ ...FILE, parameters: { drive: 2 } }] } as any
    await settled(form)
    expect(form.value.x).to.be.undefined
  })

  it("works with the keyboard and only opens if it can be changed", async () => {
    const form = await createForm([FILE])
    await open(form)
    press(rows(form)[0], "ArrowDown")
    await settled(form)
    press(rows(form)[1], "Enter")
    await settled(form)
    expect(form.value.x).to.equal("all-1")
    expect(form.querySelector("formsey-styled-form")!.shadowRoot!.activeElement?.className, "the button has the focus again").to.equal("choose")
    form.definition = { type: "form", fields: [{ ...FILE, readonly: true }] } as any
    await settled(form)
    await find<PickerField>(form, "x").open()
    expect(isOpen(form)).to.be.false
    expect(shown(form)).to.deep.equal(["File all-1"])
    expect(find(form, "x").querySelectorAll(".remove").length).to.equal(0)
  })
})
