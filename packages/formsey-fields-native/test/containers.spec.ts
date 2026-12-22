import { expect } from "@open-wc/testing";
import "../index";
import type { DialogSectionField, PopupSectionField, RepeatingSectionField, TabsField } from "../index";
import { accessible, createForm, find, press, query, record, settled, type } from "./helpers";

const REQUIRED = [{ type: "string", name: "a", label: "A", required: true }]

/** All containers with the path of the required field in them and a value that opens the section. */
const CONTAINERS: { [name: string]: { definition: any, path: string, value?: any } } = {
  form: { definition: { type: "form", name: "x", fields: REQUIRED }, path: "x.a" },
  "form without a name": { definition: { type: "form", fields: REQUIRED }, path: "a" },
  panel: { definition: { type: "panel", name: "x", label: "Panel", fields: REQUIRED }, path: "x.a" },
  optionalSection: { definition: { type: "optionalSection", name: "x", label: "Optional", fields: REQUIRED }, path: "x.a", value: { x: {} } },
  selectableSection: { definition: { type: "selectableSection", name: "x", label: "Selectable", selections: [{ label: "One", value: "1", fields: REQUIRED }, { label: "Two", value: "2" }] }, path: "x.a" },
  repeatingSection: { definition: { type: "repeatingSection", name: "x", label: "Repeating", min: 1, fields: REQUIRED }, path: "x[0].a" },
  tabs: { definition: { type: "tabs", name: "x", selections: [{ label: "One", value: "1", fields: [{ type: "string", name: "b", label: "B" }] }, { label: "Two", value: "2", fields: REQUIRED }] }, path: "x.a" },
  table: { definition: { type: "table", name: "x", label: "Table", layout: { xs: { formatter: "table", columns: [{ field: "a", visible: true }] } }, fields: REQUIRED }, path: "x.data[0].a", value: { x: { data: [{}] } } },
  responsivePanel: { definition: { type: "responsivePanel", name: "x", first: { type: "form", fields: REQUIRED }, second: { type: "form", fields: [] } }, path: "x.a" }
}

for (const [name, { definition, path, value }] of Object.entries(CONTAINERS)) {
  describe(`container ${name}`, () => {
    it("renders and is accessible", async () => {
      await accessible(await createForm([definition], value))
    })

    it("validates its fields", async () => {
      const form = await createForm([definition], value)
      const errors = record(form, "invalid")
      expect(form.reportValidity()).to.be.false
      await settled(form)
      expect([...errors[0].keys()]).to.deep.equal([path])
      expect(form.focusField(path)).to.be.true
      expect(find(form, path).contains(form.querySelector("formsey-styled-form")!.shadowRoot!.activeElement)).to.be.true
    })

    it("stores and reports changes under the path of the field", async () => {
      const form = await createForm([definition], value)
      const changes = record(form, "change")
      type(query(form, path, "input"), "hello")
      expect(changes[changes.length - 1].name).to.equal(path)
      expect(form.getValue(path)).to.equal("hello")
      await settled(form)
      expect(form.reportValidity()).to.be.true
    })
  })
}

describe("sections", () => {
  it("optional section only has a value while it is on", async () => {
    const form = await createForm([{ type: "optionalSection", name: "x", controlLabel: "On", fields: REQUIRED }])
    expect(form.checkValidity()).to.be.true
    query(form, "x", "input[type=checkbox]").click()
    await settled(form)
    expect(form.value).to.deep.equal({ x: {} })
    expect(form.checkValidity()).to.be.false
    query(form, "x", "input[type=checkbox]").click()
    await settled(form)
    expect(form.value.x).to.be.undefined
  })

  it("repeating section adds, moves and removes entries", async () => {
    const form = await createForm([{ type: "repeatingSection", name: "x", label: "X", max: 3, sortable: true, fields: [{ type: "string", name: "a", label: "A" }] }], { x: [{ a: "1" }, { a: "2" }] })
    await accessible(form)
    const section = find<RepeatingSectionField>(form, "x")
    query(form, "x", ".fs-add").click()
    await settled(form)
    expect(form.value.x.length).to.equal(3)
    expect(section.querySelector(".fs-add"), "maximum reached").to.be.null
    type(query(form, "x[2].a", "input"), "3")
    section.move(2, 0)
    await settled(form)
    expect(form.value.x.map((e: any) => e.a)).to.deep.equal(["3", "1", "2"])
    expect(query(form, "x[0].a", "input").value).to.equal("3")
    section.querySelectorAll<HTMLElement>(".fs-remove")[1].click()
    await settled(form)
    expect(form.value.x.map((e: any) => e.a)).to.deep.equal(["3", "2"])
    press(section.querySelector(".fs-move")!, "ArrowDown")
    expect(form.value.x.map((e: any) => e.a)).to.deep.equal(["2", "3"])
  })

  it("selectable section starts over with another selection", async () => {
    const field = (name: string) => ({ type: "string", name, label: name })
    const form = await createForm([{ type: "selectableSection", name: "x", key: "kind", control: "multipleChoice", label: "X", selections: [{ label: "One", value: "1", fields: [field("a")] }, { label: "Two", value: "2", fields: [field("b")], default: { b: "x" } }] }])
    expect(form.value).to.deep.equal({ x: { kind: "1" } })
    type(query(form, "x.a", "input"), "hello")
    await settled(form)
    find(form, "x").querySelectorAll<HTMLElement>("input[type=radio]")[1].click()
    await settled(form)
    expect(form.value).to.deep.equal({ x: { kind: "2", b: "x" } })
  })

  it("tabs show the tab with the error and work with the keyboard", async () => {
    const form = await createForm([CONTAINERS.tabs.definition])
    const tabs = find<TabsField>(form, "x")
    const buttons = tabs.querySelectorAll<HTMLElement>("[role=tab]")
    form.reportValidity()
    await settled(form)
    expect(tabs.selectedIndex).to.equal(1)
    await accessible(form)
    press(buttons[1], "ArrowLeft")
    expect(tabs.selectedIndex).to.equal(0)
    press(buttons[0], "End")
    expect(tabs.selectedIndex).to.equal(1)
  })
})

describe("paths", () => {
  it("does not show the value of the form in a field without a name", async () => {
    const form = await createForm([{ type: "string", label: "A" } as any, { type: "string", name: "b" } as any], { b: "x" })
    expect(form.nestedFields()[0].nestedFields()[0].nestedFields().map(field => field.value)).to.deep.equal([undefined, "x"])
  })

  it("finds the field with the name, not an unnamed field in it", async () => {
    const form = await createForm(["dialogSection", "popupSection", "form"].map((type, i) => ({ type, name: "x" + i, trigger: { type: "button", text: "Open" }, fields: [{ type: "button", text: "Unnamed" }, { type: "string", name: "a", label: "A" }] })))
    for (let i = 0; i < 3; i++) {
      expect(form.findField("x" + i)?.definition?.name).to.equal("x" + i)
    }
    expect(form.findField("x2.a")?.definition?.name).to.equal("a")
  })
})

describe("dialog and popup", () => {
  const dialog = {
    type: "dialogSection", name: "x", header: "Details", trigger: { type: "button", text: "Open" }, fields: REQUIRED,
    actions: [{ type: "button", name: "ok", text: "OK", theme: "primary" }, { type: "button", name: "cancel", text: "Cancel" }]
  }

  it("dialog validates before it closes", async () => {
    const form = await createForm([dialog])
    const clicks = record(form, "click")
    const field = find<DialogSectionField>(form, "x")
    query(form, "x", "button").click()
    await settled(form)
    await accessible(form)
    press(field.querySelector("dialog input")!, "Enter")
    await settled(form)
    expect(field.visible, "still open").to.be.true
    type(field.querySelector<HTMLInputElement>("dialog input")!, "hello")
    await settled(form)
    press(field.querySelector("dialog input")!, "Enter")
    await settled(form)
    expect(field.visible).to.be.false
    expect(form.value).to.deep.equal({ x: { a: "hello" } })
    expect(clicks.map(click => click?.name)).to.contain("x.ok")
  })

  it("cancel restores the previous value", async () => {
    const form = await createForm([dialog], { x: { a: "before" } })
    const field = find<DialogSectionField>(form, "x")
    await field.open()
    await settled(form)
    type(field.querySelector<HTMLInputElement>("dialog input")!, "after")
    expect(form.value.x.a).to.equal("after")
    field.querySelectorAll<HTMLElement>("footer button")[1].click()
    await settled(form)
    expect(field.visible).to.be.false
    expect(form.value).to.deep.equal({ x: { a: "before" } })
  })

  it("popup opens, focuses its form and closes with Escape", async () => {
    const form = await createForm([{ type: "popupSection", name: "x", trigger: { type: "button", text: "Open" }, fields: REQUIRED }])
    const field = find<PopupSectionField>(form, "x")
    const trigger = query(form, "x", "button")
    trigger.click()
    await settled(form)
    await accessible(form)
    const root = form.querySelector("formsey-styled-form")!.shadowRoot!
    expect(root.activeElement === field.querySelector(".popup input"), "focus").to.be.true
    type(field.querySelector<HTMLInputElement>(".popup input")!, "hello")
    expect(form.value).to.deep.equal({ x: { a: "hello" } })
    press(root.activeElement!, "Escape")
    await settled(form)
    expect(field.visible).to.be.false
    expect(root.activeElement === trigger, "focus").to.be.true
  })
})

describe("table", () => {
  const table = (options = {}) => ({
    type: "table", name: "t", label: "Table", key: "id", selectable: true, pageLength: 2, ...options,
    layout: { xs: { formatter: "table", columns: [{ field: "a", visible: true, sortable: true, searchable: true }, { field: "n", visible: true, sortable: true }] } },
    fields: [{ type: "string", name: "a", label: "A" }, { type: "number", name: "n", label: "N" }]
  })
  const data = () => [{ id: "1", a: "banana", n: 10 }, { id: "2", a: "Apple", n: 9 }, { id: "3", a: "cherry", n: 100 }]
  const cells = (form: any) => [...find(form, "t").querySelectorAll<HTMLInputElement>(".cell input[type=text]")].map(input => input.value)

  it("pages, sorts and searches", async () => {
    const form = await createForm([table()], { t: { data: data() } })
    await accessible(form)
    expect(cells(form)).to.deep.equal(["banana", "Apple"])
    const buttons = () => find(form, "t").querySelectorAll<HTMLButtonElement>(".tnav button")
    buttons()[2].click()
    await settled(form)
    expect(cells(form)).to.deep.equal(["cherry"])
    expect(buttons()[2].disabled).to.be.true
    const sort = find(form, "t").querySelectorAll<HTMLElement>(".th>button")
    sort[1].click()
    await settled(form)
    expect(cells(form)).to.deep.equal(["Apple", "banana"])
    sort[1].click()
    await settled(form)
    expect(cells(form)).to.deep.equal(["cherry", "banana"])
    type(find(form, "t").querySelector<HTMLInputElement>(".ts input")!, "AN")
    await settled(form)
    expect(cells(form)).to.deep.equal(["banana"])
  })

  it("keeps the selection when it is sorted", async () => {
    const form = await createForm([table()], { t: { data: data() } })
    find(form, "t").querySelectorAll<HTMLElement>(".cell input[type=checkbox]")[1].click()
    expect(form.value.t.selections).to.deep.equal(["2"])
    await settled(form)
    find(form, "t").querySelectorAll<HTMLElement>(".th>button")[0].click()
    await settled(form)
    expect(find(form, "t").querySelectorAll<HTMLInputElement>(".cell input[type=checkbox]")[0].checked).to.be.true
  })
})
