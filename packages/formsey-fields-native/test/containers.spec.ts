import { aTimeout, expect } from "@open-wc/testing";
import { sendKeys } from "@web/test-runner-commands";
import { FieldClickEvent, type Form, type FormDefinition, registerDataSource } from "@formsey/core";
import "../index";
import type { DialogSectionField, PagesField, PopupSectionField, RepeatingSectionField, TabsField } from "../index";
import { accessible, createForm, find, press, query, record, settled, type, waitUntil } from "./helpers";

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
  pages: { definition: { type: "pages", name: "x", progress: "labels", pages: [{ label: "One", value: "1", fields: [{ type: "string", name: "b", label: "B" }] }, { label: "Two", value: "2", fields: REQUIRED }] }, path: "x.a" },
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

  describe("plain values", () => {
    const FIELD = { type: "string", name: "a", label: "A" }

    it("are the entries of a repeating section", async () => {
      const form = await createForm([{ type: "repeatingSection", name: "x", label: "X", plainValues: true, fields: [FIELD] }], { x: ["1", "2"] })
      const section = find<RepeatingSectionField>(form, "x")
      expect(query(form, "x[1].a", "input").value).to.equal("2")
      const changes = record(form, "input")
      type(query(form, "x[1].a", "input"), "3")
      expect(changes.at(-1).value).to.deep.equal({ x: ["1", "3"] })
      query(form, "x", ".fs-add").click()
      await settled(form)
      expect(form.value.x, "an empty entry").to.deep.equal(["1", "3", null])
      expect(query(form, "x[2].a", "input").value).to.equal("")
      section.move(1, 0)
      await settled(form)
      section.querySelectorAll<HTMLElement>(".fs-remove")[1].click()
      await settled(form)
      expect(form.value.x).to.deep.equal(["3", null])
    })

    it("are the data of a table", async () => {
      const form = await createForm([{ type: "table", name: "x", label: "X", plainValues: true, addRows: true, fields: [FIELD] }], { x: { data: ["1", "2"] } })
      expect(query(form, "x.data[0].a", "input").value).to.equal("1")
      type(query(form, "x.data[0].a", "input"), "3")
      expect(form.value.x.data).to.deep.equal(["3", "2"])
      query(form, "x", ".footer>.fs-add").click()
      await settled(form)
      type(query(form, "x.data[2].a", "input"), "4")
      await settled(form)
      expect(form.value.x.data).to.deep.equal(["3", "2", "4"])
      query(form, "x", ".row .fs-remove").click()
      await settled(form)
      expect(form.value.x.data).to.deep.equal(["2", "4"])
    })

    it("can be lists themselves, and other values are never changed", async () => {
      const fields = [{ type: "repeatingSection", name: "x", plainValues: true, fields: [{ type: "checkboxes", name: "c", options: [{ label: "R", value: "r" }, { label: "G", value: "g" }] }] }, { type: "repeatingSection", name: "y", plainValues: true, fields: [FIELD, { type: "string", name: "b" }] }]
      const form = await createForm(fields, { x: [["r"]], y: [{ a: "1" }] })
      find(form, "x[0].c").querySelectorAll<HTMLElement>("input")[1].click()
      expect(form.value.x).to.deep.equal([["r", "g"]])
      type(query(form, "y[0].b", "input"), "2")
      expect(form.value.y, "with several fields").to.deep.equal([{ a: "1", b: "2" }])
    })

    it("are found in entries that have been stored as objects", async () => {
      const form = await createForm([{ type: "repeatingSection", name: "x", plainValues: true, fields: [FIELD] }], { x: [{ a: "1" }, "2"] })
      expect(query(form, "x[0].a", "input").value).to.equal("1")
      type(query(form, "x[1].a", "input"), "3")
      expect(form.value.x).to.deep.equal(["1", "3"])
    })

    it("are kept when the definition does not have them anymore", async () => {
      for (const fields of [[FIELD], [FIELD, { type: "string", name: "b" }]]) {
        const form = await createForm([{ type: "table", name: "t", addRows: true, fields }, { type: "repeatingSection", name: "x", fields }], { t: { data: ["1", null] }, x: ["1", null] })
        for (const path of ["t.data", "x"]) {
          expect(query(form, `${path}[0].a`, "input").value, path).to.equal("1")
          type(query(form, `${path}[1].a`, "input"), "2")
          await settled(form)
        }
        expect(form.value).to.deep.equal({ t: { data: [{ a: "1" }, { a: "2" }] }, x: [{ a: "1" }, { a: "2" }] })
      }
    })

    it("follow rules and show errors", async () => {
      const form = await createForm([{ type: "checkbox", name: "on" }, { type: "repeatingSection", name: "x", plainValues: true, fields: [{ ...FIELD, required: true, visible: { field: "on", is: true } }] }], { on: true, x: ["1", null] })
      expect(form.reportValidity()).to.be.false
      expect([...form.errors!.keys()]).to.deep.equal(["x[1].a"])
      query(form, "on", "input").click()
      await settled(form)
      expect(form.value.x).to.deep.equal([null, null])
      query(form, "on", "input").click()
      await settled(form)
      expect(form.value.x, "shown again").to.deep.equal(["1", null])
    })
  })

  for (const [name, field, value] of [
    ["repeating section", { type: "repeatingSection", separator: "or" }, [{ a: "1" }]],
    ["table", { type: "table", addRows: true }, { data: [{ a: "1" }] }]
  ] as [string, any, any][]) {
    it(`${name} shows a text next to the plus`, async () => {
      const define = (addText?: string) => [{ ...field, name: "x", label: "X", addText, fields: [{ type: "string", name: "a", label: "A" }] }]
      const form = await createForm(define("Add button"), { x: value })
      await accessible(form)
      const add = query(form, "x", ".fs-add"), icon = add.querySelector("fs-icon")!
      expect(add.textContent!.trim()).to.equal("Add button")
      expect(add.hasAttribute("aria-label"), "the text is the name").to.be.false
      expect(add.offsetWidth).to.be.greaterThan(add.offsetHeight * 2)
      const left = icon.getBoundingClientRect().left
      add.querySelector("span")!.click()
      await settled(form)
      expect((form.value.x.data || form.value.x).length).to.equal(2)

      const plain = await createForm(define(), { x: value })
      const round = query(plain, "x", ".fs-add")
      expect(round.getAttribute("aria-label")).to.be.ok
      expect(round.offsetWidth).to.equal(round.offsetHeight)
      expect(round.offsetHeight, "as high as without a text").to.equal(add.offsetHeight)
      expect(round.querySelector("fs-icon")!.getBoundingClientRect().left, "the plus stays where it is").to.be.closeTo(left, 1)
    })
  }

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

  it("repeating section can be locked", async () => {
    const form = await createForm([{ type: "checkbox", name: "on" }, { type: "repeatingSection", name: "x", label: "X", disabled: { field: "on", isNot: true }, fields: [{ type: "string", name: "a", label: "A" }] }], { x: [{ a: "1" }, { a: "2" }] })
    const buttons = () => find(form, "x").querySelectorAll(".fs-add, .fs-remove, .fs-move").length
    expect(buttons()).to.equal(0)
    form.setValue("on", true)
    await settled(form)
    expect(buttons()).to.equal(5)
  })

  it("repeating section has a text between the entries", async () => {
    const form = await createForm([{ type: "repeatingSection", name: "x", label: "X", separator: "or", fields: [{ type: "string", name: "a", label: "A" }] }], { x: [{ a: "1" }, { a: "2" }, { a: "3" }] })
    const texts = () => [...find(form, "x").querySelectorAll(".form")].map(entry => entry.querySelector(".fs-separator")?.textContent)
    expect(texts()).to.deep.equal([undefined, "or", "or"])
    query(form, "x", ".fs-remove").click()
    await settled(form)
    expect(texts()).to.deep.equal([undefined, "or"])
  })

  it("nothing jumps when an entry of a repeating section is removed", async () => {
    const animate = Element.prototype.animate
    // Stops at the beginning
    Element.prototype.animate = function (...options) {
      const animation = animate.apply(this, options)
      animation.pause()
      return animation
    }
    try {
      for (const separator of [undefined, "or"]) {
        for (const index of [0, 1]) {
          const form = await createForm([{ type: "repeatingSection", name: "x", separator, fields: [{ type: "string", name: "a", label: "A" }] }], { x: [{ a: "1" }, { a: "2" }, { a: "3" }] })
          const inputs = () => [...find(form, "x").querySelectorAll("input")]
          const position = (input: Element) => input.getBoundingClientRect().top - form.getBoundingClientRect().top
          const last = inputs()[2], before = position(last)
          find(form, "x").querySelectorAll<HTMLElement>(".fs-remove")[index].click()
          await settled(form)
          expect(inputs().length).to.equal(2)
          expect(inputs()[1]).to.equal(last)
          expect(position(last), `${separator}, entry ${index}`).to.be.closeTo(before, 0.5)
        }
      }
    } finally {
      Element.prototype.animate = animate
    }
  })

  it("repeating section changes the order by drag and drop", async () => {
    // The last entry is higher than the others
    const form = await createForm([{ type: "repeatingSection", name: "x", label: "X", fields: [{ type: "text", name: "a", label: "A" }] }], { x: ["1", "2", "3"].map(a => ({ a })) })
    await settled(form)
    const section = find<RepeatingSectionField>(form, "x")
    const entries = () => [...section.querySelectorAll<HTMLElement>(".form")]
    entries()[2].style.minHeight = "200px"
    const values = () => form.value.x.map((e: any) => e.a).join("")
    const pointer = (type: string, i: number, clientY: number) => entries()[i].querySelector(".fs-move")!.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, button: 0, pointerId: 1, clientY }))
    HTMLElement.prototype.setPointerCapture = () => { }
    try {
      const drag = async (from: number, distance: number, end = "pointerup") => {
        const { top } = entries()[from].getBoundingClientRect()
        pointer("pointerdown", from, top + 10)
        pointer("pointermove", from, top + 10 + distance)
        expect(section.querySelector("[sorting]"), "sorting").to.equal(Math.abs(distance) > 2 ? entries()[from].parentElement : null)
        const shifted = entries().map(entry => entry.style.transform != "")
        pointer(end, from, top + 10 + distance)
        await settled(form)
        expect(entries().every(entry => entry.style.transform == ""), "nothing stays shifted").to.be.true
        return shifted
      }
      expect(await drag(0, 2), "only a click").to.deep.equal([false, false, false])
      const height = entries()[0].offsetHeight
      expect(await drag(0, height * 0.7)).to.deep.equal([true, true, false])
      expect(values()).to.equal("213")
      expect(await drag(2, -10000)).to.deep.equal([true, true, true])
      expect(values()).to.equal("321")
      await drag(0, 10000, "pointercancel")
      expect(values(), "cancelled").to.equal("321")
    } finally {
      delete (HTMLElement.prototype as any).setPointerCapture
    }
    const fixed = await createForm([{ type: "repeatingSection", name: "x", label: "X", sortable: false, fields: [] }], { x: [{}, {}] })
    expect(find(fixed, "x").querySelector(".fs-move")).to.be.null
  })

  it("sections change their height smoothly", async () => {
    const field = (name: string) => ({ type: "string", name, label: name })
    const form = await createForm([
      { type: "optionalSection", name: "o", controlLabel: "O", fields: [field("a")] },
      { type: "selectableSection", name: "s", key: "kind", control: "multipleChoice", label: "S", selections: [{ label: "One", value: "1", fields: [field("a")] }, { label: "Two", value: "2", fields: [field("a"), field("b")] }] },
      { type: "tabs", name: "t", selections: [{ label: "One", name: "1", fields: [field("a")] }, { label: "Two", name: "2", fields: [field("a"), field("b")] }] }
    ])
    const grows = async (path: string, box: string, control: string, index: number) => {
      const element = find(form, path).querySelector<HTMLElement>(box)!
      const before = element.offsetHeight
      find(form, path).querySelectorAll<HTMLElement>(control)[index].click()
      await settled(form)
      const [animation, ...others] = element.getAnimations().filter(animation => animation.id == "resize")
      expect(others, path).to.be.empty
      for (let i = 0; i < 4; i++) {
        await new Promise(resolve => requestAnimationFrame(resolve))
      }
      const frames = (<KeyframeEffect>animation.effect).getKeyframes()
      expect(frames[0].height, path).to.equal(before + "px")
      animation.finish()
      expect(frames[1].height, path).to.equal(element.offsetHeight + "px")
      return element.offsetHeight - before
    }
    expect(await grows("o", "section", "input", 0)).to.be.greaterThan(0)
    expect(await grows("o", "section", "input", 0)).to.be.lessThan(0)
    expect(await grows("s", "section", "input[type=radio]", 1)).to.be.greaterThan(0)
    expect(await grows("t", ".container", "[role=tab]", 1)).to.be.greaterThan(0)
    expect(await grows("t", ".container", "[role=tab]", 0)).to.be.lessThan(0)
  })

  it("nothing in a section moves or changes its size while the height changes", async () => {
    const field = (name: string) => ({ type: "string", name, label: name })
    const selections = [{ label: "One", value: "1", fields: [field("a")] }, { label: "Two", value: "2", fields: [field("a"), field("b"), field("c")] }]
    const form = await createForm([
      { type: "optionalSection", name: "o", control: "switch", controlLabel: "O", fields: [field("a"), field("b")] },
      { type: "selectableSection", name: "s", key: "kind", control: "multipleChoice", label: "S", selections }
    ])
    const check = async (path: string, control: string, index: number) => {
      const section = find(form, path).querySelector<HTMLElement>("section")!
      find(form, path).querySelectorAll<HTMLElement>(control)[index].click()
      let animation!: Animation
      for (let i = 0; i < 60 && !animation; i++) {
        await new Promise(resolve => requestAnimationFrame(resolve))
        animation = section.getAnimations().find(({ id }) => id == "resize")!
      }
      // Must not end before it is looked at, also on a slow computer
      animation.playbackRate = 0.01
      await settled(form)
      for (let i = 0; i < 4; i++) await new Promise(resolve => requestAnimationFrame(resolve))
      const places = () => {
        const { top } = section.getBoundingClientRect()
        return [...section.querySelectorAll(":is(label, input, button)")].map(element => element.getBoundingClientRect()).map(box => [box.top - top, box.height].map(Math.round).join())
      }
      animation.pause()
      const during = [0, 60, 120, 200].map(time => {
        animation.currentTime = time
        return places()
      })
      animation.playbackRate = 1
      animation.finish()
      await animation.finished
      await new Promise(resolve => requestAnimationFrame(resolve))
      for (const each of during) expect(each, `${path} ${index}`).to.deep.equal(places())
      expect(section.hasAttribute("resizing")).to.equal(false)
    }
    await check("o", "input", 0)
    for (const index of [1, 0]) await check("s", "input[type=radio]", index)
  })

  it("optional section can have another form while it is off", async () => {
    const field = (name: string) => ({ type: "string", name, label: name })
    const section = { type: "optionalSection", controlLabel: "On", fields: [field("a")], off: { fields: [field("b")] } }
    const form = await createForm([{ ...section, name: "x" }, { type: "form", name: "f", fields: [{ ...section, key: "state" }, field("c")] }], { f: { b: "stays", c: "c" } })
    await accessible(form)
    expect(form.value).to.deep.equal({ x: { on: false }, f: { state: false, b: "stays", c: "c" } })
    type(query(form, "x.b", "input"), "reason")
    await settled(form)
    expect(form.value.x).to.deep.equal({ on: false, b: "reason" })
    query(form, "x", "input[type=checkbox]").click()
    form.findField("f")!.querySelector<HTMLElement>("input[type=checkbox]")!.click()
    await settled(form)
    expect(form.value).to.deep.equal({ x: { on: true }, f: { state: true, c: "c" } })
    expect(!!form.findField("x.a") && !form.findField("x.b")).to.be.true
  })

  it("optional section shows the form its stored values belong to", async () => {
    const section = { type: "optionalSection", controlLabel: "On", fields: REQUIRED, off: { fields: [{ type: "string", name: "b", label: "B" }] } }
    const form = await createForm([{ ...section, name: "x" }, { type: "form", name: "f", fields: [section] }], { x: { on: true, a: "1" }, f: { a: "2" } })
    expect(form.value).to.deep.equal({ x: { on: true, a: "1" }, f: { on: true, a: "2" } })
  })

  it("selectable section can start without a selection", async () => {
    const field = (name: string) => ({ type: "string", name, label: name })
    const section = { type: "selectableSection", key: "kind", control: "multipleChoice", label: "X", preselect: false, required: true, selections: [{ label: "One", value: "1", fields: [field("a")] }, { label: "Two", value: "2", fields: [field("b")] }] }
    for (const name of ["x", undefined]) {
      const form = await createForm([{ ...section, name }])
      const path = name ? "x." : ""
      expect(form.value?.kind ?? form.value?.x).to.be.undefined
      expect(form.findField(path + "a")).to.be.undefined
      expect(form.reportValidity()).to.be.false
      expect([...form.errors!.keys()]).to.deep.equal([path + "kind"])
      await settled(form)
      await accessible(form)
      form.querySelector("formsey-styled-form")!.shadowRoot!.querySelectorAll<HTMLElement>("input[type=radio]")[1].click()
      await settled(form)
      expect(name ? form.value.x : form.value).to.deep.equal({ kind: "2" })
      expect(form.checkValidity()).to.be.true
    }
  })

  it("selectable section does not select a selection without a value and a label", async () => {
    for (const name of ["x", undefined]) {
      const section = { type: "selectableSection", name, key: "kind", label: "X" }
      const form = await createForm([{ ...section, selections: [{}] }])
      let changes = 0
      form.addEventListener("change", () => changes++)
      await settled(form)
      expect(changes).to.equal(0)
      expect(form.value?.kind ?? form.value?.x?.kind).to.be.undefined
      form.definition = <any>{ type: "form", fields: [{ ...section, selections: [{ label: "One" }] }] }
      await settled(form)
      expect(name ? form.value.x : form.value).to.deep.equal({ kind: "One" })
    }
  })

  it("selectable section can keep the values of the other selections", async () => {
    const field = (name: string) => ({ type: "string", name, label: name })
    const section = { type: "selectableSection", key: "kind", control: "multipleChoice", label: "X", keepValues: true, selections: [{ label: "One", value: "1", fields: [field("a")] }, { label: "Two", value: "2", fields: [field("b")], default: { b: "x" } }] }
    for (const name of ["x", undefined]) {
      const form = await createForm([{ type: "form", name: "f", fields: [{ ...section, name }] }])
      const path = name ? "f.x." : "f."
      const value = () => name ? form.value.f.x : form.value.f
      const select = async (i: number) => {
        form.querySelector("formsey-styled-form")!.shadowRoot!.querySelectorAll<HTMLElement>("input[type=radio]")[i].click()
        await settled(form)
      }
      type(query(form, path + "a", "input"), "one")
      await settled(form)
      await select(1)
      expect(value()).to.deep.equal({ kind: "2", a: "one", b: "x" })
      type(query(form, path + "b", "input"), "two")
      await settled(form)
      await select(0)
      await select(1)
      expect(value()).to.deep.equal({ kind: "2", a: "one", b: "two" })
    }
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

  it("selectable section without a name keeps the values of the first selection and drops them with another one", async () => {
    const field = (name: string) => ({ type: "string", name, label: name })
    const section = { type: "selectableSection", key: "kind", control: "multipleChoice", label: "X", selections: [{ label: "One", value: "1", fields: [field("a")] }, { label: "Two", value: "2", fields: [field("b")] }] }
    const form = await createForm([{ type: "form", name: "f", fields: [section, field("c")] }], { f: { a: "hello", c: "world" } })
    expect(form.value).to.deep.equal({ f: { kind: "1", a: "hello", c: "world" } })
    form.querySelector("formsey-styled-form")!.shadowRoot!.querySelectorAll<HTMLElement>("input[type=radio]")[1].click()
    await settled(form)
    expect(form.value).to.deep.equal({ f: { kind: "2", c: "world" } })
  })

  it("columns can be resized with the mouse and the keyboard", async () => {
    const field = (name: string) => ({ type: "string", name, label: name })
    const columns = (properties = {}) => ({ formatter: "columns", columns: [1, 1, { width: 2, horizontal: "left" }], gaps: "wide", resizable: true, ...properties })
    const section = (layout: any) => ({ type: "form", name: "f", fields: ["a", "b", "c"].map(field), layout })
    const form = await createForm([section({ xs: columns() })])
    form.style.cssText = "display:block;width:900px"
    await settled(form)
    const grid = find(form, "f").querySelector<HTMLElement>(".ffg")!
    const widths = () => getComputedStyle(grid).gridTemplateColumns.split(" ").map(parseFloat).map(Math.round)
    const dividers = () => [...grid.querySelectorAll<HTMLElement>(".fdv")]
    await accessible(form)
    const [a, b, c] = widths()
    expect([dividers().length, a == b, c > a]).to.deep.equal([2, true, true])
    const divider = dividers()[0], input = find(form, "f.a").querySelector("input")!
    const place = divider.getBoundingClientRect()
    expect(Math.round(place.left + place.width / 2 - grid.getBoundingClientRect().left), "in the middle of the gap").to.be.closeTo(a + 8, 1)
    divider.setPointerCapture = () => undefined
    const pointer = (type: string, clientX: number) => divider.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, button: 0, clientX }))
    pointer("pointerdown", 300)
    pointer("pointermove", 350)
    await settled(form)
    expect(widths()).to.deep.equal([a + 50, b - 50, c])
    pointer("pointermove", 2000)
    await settled(form)
    expect(widths()[1], "keeps a minimum").to.be.closeTo(64, 1)
    pointer("pointermove", 300)
    pointer("pointerup", 300)
    pointer("pointermove", 500)
    await settled(form)
    expect(widths()).to.deep.equal([a, b, c])
    press(dividers()[1], "ArrowRight")
    await settled(form)
    expect(widths()).to.deep.equal([a, b + 16, c - 16])
    dividers()[1].dispatchEvent(new MouseEvent("dblclick", { bubbles: true }))
    await settled(form)
    expect(widths()).to.deep.equal([a, b, c])
    expect(find(form, "f.a").querySelector("input"), "the fields stay").to.equal(input)
    form.definition = { type: "form", fields: [section({ xs: columns({ resizable: false }) })] } as any
    await settled(form)
    expect(dividers().length).to.equal(0)
  })

  it("the header of a panel is a shade of its background", async () => {
    const panel = (name: string, backgroundColor?: string) => ({ type: "panel", name, label: name, fields: [], layout: { xs: { formatter: "columns", columns: [1], backgroundColor } } })
    const form = await createForm([panel("a"), panel("b", "1"), panel("c", "2")], {}, "native", { colors: { light: { "--formsey-surface": "rgb(1, 2, 3)", "--formsey-bg-1": "rgb(209, 250, 218)", "--formsey-bg-2": "rgb(20, 40, 60)" }, dark: {} } })
    const colors = (name: string) => {
      const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!
      const header = find(form, name).querySelector("header")!
      return [header, header.parentElement!].map(element => {
        context.clearRect(0, 0, 1, 1)
        context.fillStyle = getComputedStyle(element).backgroundColor
        context.fillRect(0, 0, 1, 1)
        return [...context.getImageData(0, 0, 1, 1).data]
      })
    }
    expect(colors("a")[0]).to.deep.equal([1, 2, 3, 255])
    const sum = ([red, green, blue]: number[]) => red + green + blue
    const [light, lightBox] = colors("b")
    expect(sum(light)).to.be.below(sum(lightBox))
    expect(light[1]).to.be.above(Math.max(light[0], light[2]))
    const [dark, darkBox] = colors("c")
    expect(sum(dark)).to.be.above(sum(darkBox))
    expect(dark[2]).to.be.above(Math.max(dark[0], dark[1]))
  })

  it("the corners of a panel are round unless its border is sharp", async () => {
    const panel = (name: string, layout?: object) => ({ type: "panel", name, label: name, fields: [], ...layout && { layout: { xs: { formatter: "columns", columns: [1], ...layout } } } })
    const form = await createForm([panel("a"), panel("b", {}), panel("c", { border: "soft" }), panel("d", { border: "sharp" }), { type: "horizontalSplitPanel", name: "s", first: panel("e", {}), second: panel("f", {}) } as any], {}, "native", { spacing: { "--formsey-border-radius": "20px" } })
    const corners = [...(find(form, "a").getRootNode() as ShadowRoot).querySelectorAll("formsey-panel")].map(element => getComputedStyle(element.firstElementChild!).borderRadius)
    expect(corners).to.deep.equal(["20px", "20px", "20px", "0px", "0px", "0px"])
  })

  it("split panels have a line between them that can be dragged", async () => {
    const panel = (name: string) => ({ fields: [{ type: "string", name, label: name }] })
    for (const type of ["horizontalSplitPanel", "verticalSplitPanel"]) {
      const form = await createForm([{ type, name: "s", first: panel("a"), second: panel("b") }])
      form.style.cssText = "display:block;width:600px"
      await settled(form)
      const isVertical = type == "verticalSplitPanel", box = (element: Element) => element.getBoundingClientRect()
      const [first, second] = [".first", ".second"].map(name => find(form, "s").querySelector<HTMLElement>(name)!), [end, start] = [first, second].map(element => box(element.querySelector(":scope>.fsh")!))
      const size = () => box(first)[isVertical ? "height" : "width"]
      if (isVertical) {
        expect(end.bottom).to.be.closeTo(start.top, 1)
        expect(end.width).to.be.closeTo(box(first).width, 1)
      } else {
        expect(end.right).to.be.closeTo(start.left, 1)
        expect(end.height).to.be.closeTo(box(first).height, 1)
      }
      const x = isVertical ? start.left + 50 : start.left + 1, y = isVertical ? start.top + 1 : start.top + 5, before = size(), move = isVertical ? 0 : 40, down = isVertical ? 10 : 0
      const fire = (type: string, dx = 0, dy = 0) => second.querySelector(":scope>.fsh")!.dispatchEvent(new PointerEvent(type, { bubbles: true, composed: true, cancelable: true, clientX: x + dx, clientY: y + dy }))
      fire("pointerdown")
      fire("pointermove", move, down)
      fire("pointerup", move, down)
      expect(size() - before, type).to.be.closeTo(move + down, 1)
      await accessible(form)
    }
  })

  it("the line between resizable areas does not cross fields over both columns", async () => {
    const layout = { formatter: "areas", columns: [1, 1], areas: ["a a", "b c", "d c", "e e", "f g"], gaps: "wide", padding: "wide", resizable: true }
    const fields = [..."abcdefg"].map(name => ({ type: "string", name, label: name }))
    const form = await createForm([{ type: "form", name: "s", fields: fields.slice(1), layout: { xs: { ...layout, areas: layout.areas.slice(1) } } }, { type: "form", name: "t", fields, layout: { xs: layout } }])
    form.style.cssText = "display:block;width:900px"
    await settled(form)
    const box = (element: Element) => element.getBoundingClientRect()
    for (const name of ["s", "t"]) {
      const dividers = [...find(form, name).querySelectorAll<HTMLElement>(".fdv")]
      const cell = (field: string) => box(find(form, `${name}.${field}`).closest(".fff")!)
      expect(dividers.length).to.equal(2)
      expect(box(dividers[0]).top).to.be.closeTo(cell("b").top, 1)
      expect(box(dividers[0]).bottom).to.be.closeTo(cell("d").bottom, 1)
      expect(box(dividers[1]).top).to.be.closeTo(cell("f").top, 1)
      expect(box(dividers[1]).bottom).to.be.closeTo(cell("f").bottom, 1)
      const width = cell("b").width
      press(dividers[1], "ArrowRight")
      await settled(form)
      expect(cell("b").width, "all rows change").to.be.closeTo(width + 16, 1)
    }
    await accessible(form)
  })

  it("the line between resizable areas starts below a field only if it is visible", async () => {
    const layout = { formatter: "areas", columns: [1, 1], areas: ["a a", "b c"], gaps: "wide", resizable: true }
    const form = await createForm([{ type: "form", name: "s", layout: { xs: layout }, fields: ["a", "b", "c"].map(name => ({ type: "string", name, label: name, visible: name == "a" ? false : undefined })) }])
    const divider = find(form, "s").querySelector(".fdv")!.getBoundingClientRect()
    const cell = find(form, "s.b").closest(".fff")!.getBoundingClientRect()
    expect(divider.top).to.be.closeTo(cell.top, 1)
    expect(divider.bottom).to.be.closeTo(cell.bottom, 1)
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

describe("pages", () => {
  const page = (name: string, required = false) => ({ label: "Page " + name, value: name, fields: [{ type: "string", name, label: name, required }] })
  const click = async (form: Form, name: string) => {
    query(form, name, "button").click()
    await settled(form)
  }

  it("goes on once the page is valid and back without checks", async () => {
    const form = await createForm([{ type: "pages", name: "x", pages: [page("a", true), page("b", true), page("c")] }])
    const pages = find<PagesField>(form, "x")
    const clicks = record(form, "click")
    expect(form.findField("x.back"), "no way back from the first page").to.be.undefined
    await accessible(form)
    await click(form, "x.next")
    expect(pages.selectedIndex).to.equal(0)
    expect(form.errors?.has("x.a")).to.be.true
    expect(form.errors?.has("x.b"), "the next page is not checked yet").to.be.false
    type(query(form, "x.a", "input"), "1")
    await click(form, "x.next")
    expect(pages.selectedIndex).to.equal(1)
    expect(find(form, "x.b").contains(form.querySelector("formsey-styled-form")!.shadowRoot!.activeElement), "first field has the focus").to.be.true
    await accessible(form)
    await click(form, "x.back")
    expect(pages.selectedIndex).to.equal(0)
    await click(form, "x.next")
    type(query(form, "x.b", "input"), "2")
    await click(form, "x.next")
    expect(form.findField("x.next"), "last page").to.be.undefined
    await click(form, "x.done")
    expect(clicks.map(click => click.name)).to.deep.equal(["x.next", "x.back", "x.next", "x.next", "x.done"])
    expect(clicks.pop().value).to.deep.equal({ a: "1", b: "2" })
  })

  it("done shows the page with an error", async () => {
    const form = await createForm([{ type: "pages", pages: [page("a", true), page("b")] }])
    const pages = form.querySelector("formsey-styled-form")!.shadowRoot!.querySelector<PagesField>("formsey-pages")!
    const clicks = record(form, "click")
    await pages.show(1)
    await click(form, "done")
    expect(pages.selectedIndex).to.equal(0)
    expect(clicks).to.be.empty
  })

  it("Enter goes on and submits the form on the last page only", async () => {
    const form = await createForm([{ type: "pages", done: { text: "Send", buttonType: "submit" }, pages: [page("a", true), page("b", true)] }], { a: "1" })
    const submits: any[] = []
    form.addEventListener("submit", e => { e.preventDefault(); submits.push(form.value) })
    press(query(form, "a", "input"), "Enter")
    await settled(form)
    expect(submits).to.be.empty
    press(query(form, "b", "input"), "Enter")
    await settled(form)
    expect(submits, "invalid").to.be.empty
    type(query(form, "b", "input"), "2")
    press(query(form, "b", "input"), "Enter")
    await settled(form)
    expect(submits).to.deep.equal([{ a: "1", b: "2" }])
  })

  it("shows a title bar and keeps the buttons in place", async () => {
    const long = { ...page("b"), icon: "Search", fields: Array.from({ length: 20 }, (_, i) => ({ type: "string", name: "b" + i, label: "B" + i })) }
    const form = await createForm([{ type: "pages", name: "x", header: true, height: 300, cancel: {}, pages: [page("a"), long] } as any])
    const pages = find<PagesField>(form, "x")
    const part = (selector: string) => pages.renderRoot.querySelector<HTMLElement>(":scope>.container>" + selector)!
    const bottom = part(".actions").offsetTop
    expect(part("header").parentElement!.offsetHeight).to.equal(300)
    expect(part("header").textContent).to.equal("Page a")
    expect(part(".page:not([hidden])").textContent, "the title is not repeated").not.to.contain("Page a")
    await accessible(form)
    await click(form, "x.next")
    expect(part("header").textContent).to.equal("Page b")
    expect(part("header fs-icon")).to.exist
    expect(part(".actions").offsetTop).to.equal(bottom)
    expect(part(".page:not([hidden])").scrollHeight).to.be.greaterThan(part(".page:not([hidden])").clientHeight)
    const left = (name: string) => query(form, name, "button").getBoundingClientRect().left
    expect(left("x.cancel")).to.be.lessThan(left("x.back"))
    expect(left("x.back")).to.be.lessThan(left("x.done"))
  })

  it("can show the button to cancel at the end and the dots at the start", async () => {
    const form = await createForm([{ type: "pages", name: "x", cancel: {}, cancelPosition: "end", pages: [page("a"), page("b"), page("c")] } as any])
    const pages = form.findField("x") as any
    await pages.show(1)
    const row = pages.renderRoot.querySelector(".actions") as HTMLElement
    const buttons = [...row.querySelectorAll("button")]
    // The tab key follows the order on the screen
    expect(buttons.map(button => (button.closest("formsey-button") as any).definition.name)).to.deep.equal(["back", "next", "cancel"])
    const lefts = [row.querySelector(".steps")!, ...buttons].map(element => element.getBoundingClientRect().left)
    expect(lefts).to.deep.equal([...lefts].sort((a, b) => a - b))
    expect(row.querySelector(".steps")!.getBoundingClientRect().left).to.be.closeTo(row.getBoundingClientRect().left, 1)
    expect(buttons[2].getBoundingClientRect().right).to.be.closeTo(row.getBoundingClientRect().right, 1)
    await click(form, "x.cancel")
    expect(pages.selectedIndex).to.equal(1)
  })

  it("leaves it to the application what cancelling means", async () => {
    const form = await createForm([{ type: "pages", name: "x", cancel: { text: "Stop" }, pages: [page("a", true), page("b")] }])
    const clicks = record(form, "click")
    form.addEventListener("click", (e: Event) => { if (e instanceof FieldClickEvent && e.detail.name == "x.cancel") e.waitUntil(Promise.reject("Not now")) })
    await click(form, "x.cancel")
    expect(clicks.map(click => click.name)).to.deep.equal(["x.cancel"])
    expect(form.errors?.size || 0, "nothing is checked").to.equal(0)
    expect(find(form, "x.cancel").textContent).to.contain("Not now")
  })

  it("keeps the current page if other pages are added or removed", async () => {
    const definition = (...names: string[]) => ({ type: "form", fields: [{ type: "pages", name: "x", done: false, pages: names.map(name => page(name)) } as any] }) as FormDefinition
    const form = await createForm(definition("a", "c").fields)
    const pages = find<PagesField>(form, "x")
    await pages.show(1)
    form.definition = definition("a", "b", "c")
    await settled(form)
    expect(pages.selectedIndex).to.equal(2)
    expect(form.findField("x.done"), "hidden").to.be.undefined
    form.definition = definition("a")
    await settled(form)
    expect(pages.selectedIndex).to.equal(0)
  })

  for (const name of ["wizard", undefined]) {
    describe(`with rules, ${name ? "with" : "without"} a name`, () => {
      const path = (field: string) => name ? `${name}.${field}` : field
      const result = (value: any) => name ? { [name]: value } : value
      const only = (page: any, is: string) => ({ ...page, name: page.value, visible: { field: "start.kind", is } })
      const create = (value?: any, rest: any = {}) => createForm([{ type: "pages", name, pages: [{ ...page("kind"), name: "start" }, only(page("mail", true), "mail"), only(page("print"), "print"), page("last")], ...rest } as any], value && result(value))
      const pagesOf = (form: Form) => form.querySelector("formsey-styled-form")!.shadowRoot!.querySelector<PagesField>("formsey-pages")!
      const dots = (form: Form) => pagesOf(form).querySelectorAll(".steps li").length

      it("skips hidden pages", async () => {
        const form = await create()
        expect(dots(form)).to.equal(2)
        type(query(form, path("start.kind"), "input"), "mail")
        await settled(form)
        expect(dots(form)).to.equal(3)
        await accessible(form)
        await click(form, path("next"))
        expect(form.findField(path("mail.mail"))).to.exist
        await click(form, path("next"))
        expect(pagesOf(form).selectedIndex, "the page is checked").to.equal(1)
        type(query(form, path("mail.mail"), "input"), "x")
        await click(form, path("next"))
        expect(form.findField(path("next"))).to.be.undefined
        expect(form.value).to.deep.equal(result({ start: { kind: "mail" }, mail: { mail: "x" } }))
      })

      it("leaves out the values and errors of hidden pages and brings the values back", async () => {
        const form = await create({ start: { kind: "mail" }, mail: { mail: "x" } })
        type(query(form, path("start.kind"), "input"), "print")
        await settled(form)
        expect(form.value).to.deep.equal(result({ start: { kind: "print" } }))
        expect(form.reportValidity()).to.be.true
        type(query(form, path("start.kind"), "input"), "mail")
        await settled(form)
        expect(form.value).to.deep.equal(result({ start: { kind: "mail" }, mail: { mail: "x" } }))
      })

      it("keeps the current page and its elements", async () => {
        const form = await create({ start: { kind: "" } })
        await pagesOf(form).show(1)
        const input = query(form, path("last"), "input")
        form.setValue(path("start.kind"), "print")
        await settled(form)
        expect(pagesOf(form).selectedIndex).to.equal(2)
        expect(query(form, path("last"), "input")).to.equal(input)
        form.setValue(path("start.kind"), "")
        await settled(form)
        expect(pagesOf(form).selectedIndex).to.equal(1)
      })

      it("Enter goes to a page that has just been added", async () => {
        const form = await create(undefined, { pages: [{ ...page("kind"), name: "start" }, only(page("mail"), "mail")] })
        const clicks = record(form, "click")
        const input = query(form, path("start.kind"), "input")
        input.focus()
        input.value = "mail"
        input.dispatchEvent(new Event("input", { bubbles: true, composed: true }))
        press(input, "Enter")
        await new Promise(resolve => setTimeout(resolve, 20))
        await settled(form)
        expect(clicks.map(click => click.name)).to.deep.equal([path("next")])
        expect(pagesOf(form).selectedIndex).to.equal(1)
      })
    })
  }
})

describe("layouts", () => {
  const layout = { xs: { formatter: "columns", columns: [1] }, m: { formatter: "columns", columns: [1, 1] } }
  const fields = ["a", "b", "c", "d"].map(name => ({ type: "string", name, label: name }))
  const section = { type: "form", name: "x", label: "X", layout, fields: [...fields, { type: "form", name: "y", label: "Y", layout, fields }] }
  const columns = (form: Form, path: string) => getComputedStyle(query(form, path, ".ffg")).gridTemplateColumns.split(" ").length
  const frames = async () => { for (let i = 0; i < 5; i++) await new Promise(done => requestAnimationFrame(done)) }

  for (const [name, definition, path] of [
    ["sections", section, "x"],
    ["tabs", { type: "tabs", name: "t", selections: [section] }, "t"],
    ["popups", { type: "popupSection", name: "p", trigger: { type: "button", text: "Open" }, layout, fields: [{ ...section, fields }] }, "p"],
    ["dialogs", { type: "dialogSection", name: "o", width: "250px", trigger: { type: "button", text: "Open" }, layout, fields: [section] }, "o"],
    ["panels", { type: "responsivePanel", name: "r", first: { type: "form", label: "1", layout, fields: [section] }, second: { type: "form", label: "2", layout, fields } }, "r"]
  ] as [string, any, string][]) {
    it(`${name} are laid out for their width without errors of the observer`, async () => {
      const errors: string[] = []
      const listener = (e: ErrorEvent) => errors.push(e.message)
      window.addEventListener("error", listener)
      try {
        const form = await createForm([])
        form.style.cssText = "display:block;width:300px"
        // A popup needs room for its whole content
        form.definition = { type: "form", layout, fields: name == "popups" ? [definition] : [...fields, definition] } as any
        await settled(form)
        find(form, path).querySelector<HTMLElement>("button")?.click()
        await settled(form)
        await frames()
        // A popup is as wide as its content
        if (name != "popups") expect(columns(form, path)).to.equal(1)
        form.style.width = "1200px"
        await frames()
        if (name == "sections") expect(columns(form, path)).to.equal(2)
        expect(errors).to.deep.equal([])
      } finally {
        window.removeEventListener("error", listener)
      }
    })
  }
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
    expect(field.hasAttribute("filled")).to.be.false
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
    expect(field.hasAttribute("filled")).to.be.true
    expect(field.visible).to.be.false
    expect(root.activeElement === trigger, "focus").to.be.true
  })

  it("popup stays open after a click on something in it that cannot have the focus", async () => {
    // Like a card or a row of the page around the form
    const around = document.body.appendChild(document.createElement("div"))
    around.tabIndex = 0
    const form = await createForm([{ type: "popupSection", name: "x", trigger: { type: "button", text: "Open" }, fields: [...REQUIRED, { type: "label", label: "Text" }] }])
    around.append(form)
    const field = find<PopupSectionField>(form, "x")
    await field.open()
    await settled(form)
    const popup = field.querySelector<HTMLElement>(".popup")!, root = form.querySelector("formsey-styled-form")!.shadowRoot!
    // What the browser does after a press on the text
    popup.focus()
    await settled(form)
    expect(field.visible).to.be.true
    expect(root.activeElement === popup, "focus").to.be.true
    around.focus()
    await settled(form)
    expect(field.visible, "the focus has left the popup").to.be.false
    around.remove()
  })

  it("popup keeps a distance to the edges of the window", async () => {
    const form = await createForm([{ type: "popupSection", name: "x", width: "5000px", trigger: { type: "button", text: "Open" }, fields: Array.from({ length: 60 }, (_, i) => ({ type: "string", name: "a" + i, label: "A" })) }])
    const field = find<PopupSectionField>(form, "x")
    form.style.cssText = "position:fixed;left:40px;top:20px"
    await field.open()
    await settled(form)
    for (let i = 0; i < 4; i++) {
      await new Promise(requestAnimationFrame)
    }
    const popup = field.querySelector(".popup")!
    popup.getAnimations().forEach(animation => animation.finish())
    const { left, right, bottom } = popup.getBoundingClientRect(), { clientWidth } = document.documentElement
    expect(left).to.be.closeTo(8, 1)
    expect(clientWidth - right).to.be.closeTo(8, 1)
    expect(innerHeight - bottom).to.be.closeTo(8, 1)
  })

  for (const maxHeight of [undefined, "50vh"]) it(`popup with a trigger like a select, ${maxHeight || "as high as possible"}`, async () => {
    const items = Array.from({ length: 80 }, (_, i) => ({ id: "i" + i, label: "Item " + i }))
    const text = "A long name that does not fit into the button ".repeat(5)
    const form = await createForm([{
      type: "popupSection", name: "x", ariaLabel: "Folder", dropdown: true, maxHeight, layout: { xs: { formatter: "columns", columns: [1], border: "soft", elevation: 1 } }, trigger: { type: "button", icon: "Copy", text },
      fields: [{ type: "tree", name: "a", ariaLabel: "Folders", items, selectOnFocus: false }]
    }], { x: { a: "i70" } })
    form.style.cssText = "display:block;width:300px"
    const field = find<PopupSectionField>(form, "x")
    const trigger = query(form, "x", "button"), popup = () => field.querySelector<HTMLElement>(".popup")!
    expect(trigger.offsetWidth).to.equal(field.offsetWidth)
    const { scrollWidth, clientWidth } = trigger.querySelector(".text")!
    expect(scrollWidth, "is cut off").to.be.greaterThan(clientWidth)
    expect(trigger.querySelector(".chevron")).to.exist
    expect(trigger.getAttribute("aria-label")).to.equal("Folder: " + text)
    expect(trigger.getAttribute("aria-expanded")).to.equal("false")
    trigger.click()
    await settled(form)
    await accessible(form)
    expect(trigger.getAttribute("aria-expanded")).to.equal("true")
    expect(popup().offsetWidth).to.equal(trigger.offsetWidth)
    expect(popup().offsetHeight).to.be.at.most(maxHeight ? innerHeight / 2 + 1 : innerHeight)
    expect(popup().scrollHeight, "can be scrolled").to.be.greaterThan(popup().clientHeight)
    // It is placed again after two frames
    for (let i = 0; i < 4; i++) {
      await new Promise(requestAnimationFrame)
    }
    const selected = popup().querySelector(".selected")!.getBoundingClientRect(), area = popup().getBoundingClientRect()
    expect(selected.top >= area.top && selected.bottom <= area.bottom, "the selected item is visible").to.be.true
    popup().querySelector<HTMLElement>(".selected")!.focus()
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true }))
    await settled(form)
    expect(field.visible).to.be.false
    expect(form.querySelector("formsey-styled-form")!.shadowRoot!.activeElement === trigger, "focus").to.be.true
    expect(trigger.getAttribute("aria-expanded")).to.equal("false")
  })

  for (const dropdown of [true, false]) it(`the second click of a double click does not reach what is below a popup${dropdown ? " with a trigger like a select" : ""}`, async () => {
    const form = await createForm([{ type: "popupSection", name: "x", dropdown, trigger: { type: "button", text: "Open" }, fields: [{ type: "button", name: "a", text: "A" }] }])
    const field = find<PopupSectionField>(form, "x")
    const reached: string[] = []
    const send = (target: Element, x: number, detail = 1) => ["pointerdown", "mousedown", "mouseup", "click", ...detail == 2 ? ["dblclick"] : []].forEach(type =>
      target.dispatchEvent(new (type == "pointerdown" ? PointerEvent : MouseEvent)(type, { bubbles: true, composed: true, clientX: x, clientY: 50, detail: type == "pointerdown" ? 0 : detail })))
    const note = (e: Event) => { reached.push(e.type) }
    const below = document.body.appendChild(document.createElement("div"))
    for (const type of ["mousedown", "mouseup", "click", "dblclick"]) {
      below.addEventListener(type, note)
    }
    form.addEventListener("click", ((e: FieldClickEvent) => e.closeable?.close(e)) as EventListener)
    const choose = async () => {
      await field.open()
      await settled(form)
      send(field.querySelector(".popup button")!, 50)
      await settled(form)
      expect(field.visible).to.be.false
    }
    below.addEventListener("touchstart", note)
    await choose()
    below.dispatchEvent(new TouchEvent("touchstart", { bubbles: true, changedTouches: [new Touch({ identifier: 1, target: below, clientX: 50, clientY: 52 })] }))
    expect(reached.splice(0)).to.deep.equal([])
    send(below, 52, 2)
    expect(reached).to.deep.equal([])
    send(below, 150)
    expect(reached, "somewhere else").to.deep.equal(["mousedown", "mouseup", "click"])
    await choose()
    reached.length = 0
    await new Promise(resolve => setTimeout(resolve, 600))
    send(below, 50, 2)
    expect(reached.length, "a slow double click").to.equal(0)
    send(below, 50)
    expect(reached.slice(-3), "a later click").to.deep.equal(["mousedown", "mouseup", "click"])
    below.remove()
  })
})

describe("table", () => {
  const table = (options = {}) => ({
    type: "table", name: "t", label: "Table", key: "id", selectable: true, pageLength: 2,
    layout: { xs: { formatter: "table", columns: [{ field: "a", visible: true, sortable: true, searchable: true }, { field: "n", visible: true, sortable: true }] } },
    fields: [{ type: "string", name: "a", label: "A" }, { type: "number", name: "n", label: "N" }],
    ...options
  })
  const data = () => [{ id: "1", a: "banana", n: 10 }, { id: "2", a: "Apple", n: 9 }, { id: "3", a: "cherry", n: 100 }]
  const cells = (form: any) => [...find(form, "t").querySelectorAll<HTMLInputElement>(".cell input[type=text]")].map(input => input.value)

  it("pages, sorts and searches", async () => {
    const form = await createForm([table()], { t: { data: data() } })
    await accessible(form)
    expect(cells(form)).to.deep.equal(["banana", "Apple"])
    const buttons = () => find(form, "t").querySelectorAll<HTMLButtonElement>(".footer button")
    buttons()[2].click()
    await settled(form)
    expect(cells(form)).to.deep.equal(["cherry"])
    expect(buttons()[2].disabled).to.be.true
    const sort = find(form, "t").querySelectorAll<HTMLElement>(".fs-sort")
    sort[1].click()
    await settled(form)
    expect(cells(form)).to.deep.equal(["Apple", "banana"])
    sort[1].click()
    await settled(form)
    expect(cells(form)).to.deep.equal(["cherry", "banana"])
    expect(form.value.t, "only the records are part of the value").to.have.all.keys("data")
    await openSearch(form)
    type(find(form, "t").querySelector<HTMLInputElement>(".filters input")!, "AN")
    await settled(form)
    expect(cells(form)).to.deep.equal(["banana"])
  })

  it("shows all rows again when the search is closed", async () => {
    const form = await createForm([table({ pageLength: undefined })], { t: { data: data() } })
    await openSearch(form)
    find(form, "t").querySelector<HTMLInputElement>(".filters input")!.focus()
    await sendKeys({ type: "an" })
    await aTimeout(20)
    await settled(form)
    expect(cells(form)).to.deep.equal(["banana"])
    await sendKeys({ press: "Escape" })
    await aTimeout(20)
    await settled(form)
    expect(find(form, "t").querySelector(".filters")).to.equal(null)
    expect(cells(form)).to.deep.equal(["banana", "Apple", "cherry"])
  })

  it("keeps the selection when it is sorted", async () => {
    const form = await createForm([table()], { t: { data: data() } })
    find(form, "t").querySelectorAll<HTMLElement>(".row .fs-check")[1].click()
    expect(form.value.t.selections).to.deep.equal(["2"])
    await settled(form)
    find(form, "t").querySelectorAll<HTMLElement>(".fs-sort")[0].click()
    await settled(form)
    expect(find(form, "t").querySelectorAll(".row .fs-check")[0].getAttribute("aria-checked")).to.equal("true")
  })

  const openSearch = async (form: any) => {
    find(form, "t").querySelector<HTMLElement>(".fs-search")!.click()
    await settled(form)
  }
  const rowsOf = (form: any) => form.value.t.data.map((record: any) => record.a)
  const button = (form: any, selector: string) => find(form, "t").querySelectorAll<HTMLButtonElement>(selector)

  it("adds and removes rows", async () => {
    const form = await createForm([table({ key: "none", addRows: true, max: 4, fields: [{ type: "string", name: "a", label: "A", required: true }, { type: "number", name: "n", label: "N", default: 7 }] })], { t: { data: data() } })
    await accessible(form)
    expect(button(form, ".fs-remove").length, "one for each visible row").to.equal(2)
    find(form, "t").querySelectorAll<HTMLElement>(".row .fs-check")[1].click()
    await settled(form)
    button(form, ".fs-remove")[0].click()
    await settled(form)
    expect(rowsOf(form)).to.deep.equal(["Apple", "cherry"])
    expect(form.value.t.selections, "the same record is selected").to.deep.equal([0])
    expect(form.querySelector("formsey-styled-form")!.shadowRoot!.activeElement, "focus").to.equal(button(form, ".fs-remove")[0])
    button(form, ".fs-add")[0].click()
    await settled(form)
    expect(form.value.t.data[2]).to.deep.equal({ n: 7 })
    expect(cells(form), "shows the page with the new row").to.deep.equal([""])
    const input = find(form, "t.data[2].a").querySelector("input")!
    expect(form.querySelector("formsey-styled-form")!.shadowRoot!.activeElement).to.equal(input)
    expect(form.reportValidity()).to.be.false
    type(input, "date")
    await settled(form)
    expect(form.reportValidity()).to.be.true
    await settled(form)
    button(form, ".fs-add")[0].click()
    await settled(form)
    expect(button(form, ".fs-add").length, "the maximum is reached").to.equal(0)
  })

  it("needs a row if it is required and starts with the minimum", async () => {
    const form = await createForm([table({ addRows: true, required: true })])
    expect(form.reportValidity()).to.be.false
    await settled(form)
    expect(find(form, "t").querySelector("[role=alert]")!.textContent).to.contain("at least one row")
    await accessible(form)
    button(form, ".fs-add")[0].click()
    await settled(form)
    expect(form.reportValidity()).to.be.true
    const minimum = await createForm([table({ addRows: true, min: 2 })])
    expect(cells(minimum)).to.deep.equal(["", ""])
    expect(button(minimum, ".fs-remove").length).to.equal(0)
    type(find(minimum, "t").querySelector<HTMLInputElement>(".cell input[type=text]")!, "first")
    await settled(minimum)
    expect(minimum.value.t.data).to.deep.equal([{ a: "first" }, {}])
  })

  it("does not move errors to other rows", async () => {
    const form = await createForm([table({ pageLength: undefined, addRows: true, fields: REQUIRED })], { t: { data: [{ a: "b" }, {}, { a: "a" }] } })
    form.reportValidity()
    await settled(form)
    const invalid = () => [...find(form, "t").querySelectorAll<HTMLInputElement>(".cell input[aria-invalid=true]")].map(input => input.value)
    expect(invalid()).to.deep.equal([""])
    button(form, ".fs-remove")[1].click()
    await settled(form)
    expect(invalid()).to.deep.equal([])
    expect(form.reportValidity()).to.be.true
  })

  it("shows all fields without a layout, one search box, headings and buttons in each row", async () => {
    const records = [{ a: "banana", n: 10, kind: "Fruit" }, { a: "Apple", n: 9, kind: "Fruit", rowActions: { copy: false } }, { a: "leek", n: 100, kind: "Vegetable" }]
    const form = await createForm([table({ selectable: false, layout: undefined, pageLength: undefined, search: true, group: "kind", rowActions: [{ type: "button", name: "copy", text: "Copy" }] })], { t: { data: records } })
    const clicks = record(form, "click")
    await accessible(form)
    expect(cells(form).length).to.equal(3)
    const headings = () => [...find(form, "t").querySelectorAll(".group")].map(group => group.textContent)
    expect(headings()).to.deep.equal(["Fruit", "Vegetable"])
    expect(button(form, ".actions button").length).to.equal(2)
    button(form, ".actions button")[1].click()
    expect(clicks.map(click => [click.name, click.value.a])).to.deep.equal([["t.copy", "leek"]])
    await openSearch(form)
    type(find(form, "t").querySelector<HTMLInputElement>(".filters input")!, "100")
    await settled(form)
    expect(cells(form)).to.deep.equal(["leek"])
    expect(form.value.t.data.length).to.equal(3)
    type(find(form, "t").querySelector<HTMLInputElement>(".filters input")!, "nothing")
    await settled(form)
    expect(find(form, "t").querySelector(".state")!.textContent).to.contain("No matches")
  })

  it("moves rows by drag and drop and with the arrow keys", async () => {
    const form = await createForm([table({ key: "none", pageLength: undefined })], { t: { data: data(), selections: [0] } })
    const field = find(form, "t")
    const elements = () => [...field.querySelectorAll<HTMLElement>(".row")]
    await accessible(form)
    const first = elements()[0], handle = first.querySelector<HTMLElement>(".fs-move")!
    // Pointer events of a script do not have a pointer to capture
    handle.setPointerCapture = () => undefined
    const top = first.getBoundingClientRect().top
    const pointer = (type: string, clientY: number) => handle.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, button: 0, clientY }))
    pointer("pointerdown", top + 5)
    pointer("pointermove", top + 1000)
    await settled(form)
    expect(first.hasAttribute("dragged")).to.be.true
    pointer("pointerup", top + 1000)
    await settled(form)
    expect(rowsOf(form)).to.deep.equal(["Apple", "cherry", "banana"])
    expect(form.value.t.selections, "the same row is selected").to.deep.equal([2])
    expect(elements()[2], "the row keeps its element").to.equal(first)
    press(handle, "ArrowUp")
    await settled(form)
    expect(rowsOf(form)).to.deep.equal(["Apple", "banana", "cherry"])
    expect(form.querySelector("formsey-styled-form")!.shadowRoot!.activeElement).to.equal(handle)
    await openSearch(form)
    type(field.querySelector<HTMLInputElement>(".filters input")!, "a")
    await settled(form)
    expect(field.querySelector(".fs-move"), "not while searching").to.be.null
    for (const options of [{ sortable: false }, { mode: "readonly" }]) {
      const fixed = await createForm([table(options)], { t: { data: data() } })
      expect(find(fixed, "t").querySelector(".fs-move")).to.be.null
    }
  })

  it("moves rows on the page that is shown", async () => {
    const form = await createForm([table({ pageLength: 2 })], { t: { data: [...data(), { id: "4", a: "date" }] } })
    button(form, ".footer button")[2].click()
    await settled(form)
    press(button(form, ".fs-move")[0], "ArrowDown")
    await settled(form)
    expect(rowsOf(form)).to.deep.equal(["banana", "Apple", "date", "cherry"])
    expect(cells(form)).to.deep.equal(["date", "cherry"])
  })

  it("does not search in another table with the same element", async () => {
    const form = await createForm([table({})], { t: { data: data() } })
    await openSearch(form)
    type(find(form, "t").querySelector<HTMLInputElement>(".filters input")!, "nothing")
    await settled(form)
    form.definition = { type: "form", fields: [table({ name: "u" })] } as any
    form.value = { u: { data: data() } }
    await settled(form)
    expect(find(form, "u").querySelector(".filters")).to.be.null
    expect(find(form, "u").querySelectorAll(".row").length).to.be.greaterThan(1)
  })

  it("selects all rows and shows how many", async () => {
    const form = await createForm([table({ pageLength: undefined })], { t: { data: data() } })
    const all = () => find(form, "t").querySelector<HTMLElement>(".head .fs-check")!
    button(form, ".row .fs-check")[0].click()
    await settled(form)
    expect(all().getAttribute("aria-checked")).to.equal("mixed")
    expect(all().querySelector(".count")!.textContent).to.equal("1")
    await accessible(form)
    all().click()
    await settled(form)
    expect(form.value.t.selections).to.deep.equal(["1", "2", "3"])
    all().click()
    await settled(form)
    expect(form.value.t.selections).to.deep.equal([])
  })

  it("only stores the changes of records from a source", async () => {
    registerDataSource("rows", async ({ start, length }) => ({ items: data().slice(start, start + length), more: start + length < 3 }))
    const form = await createForm([table({ source: "rows", pageLength: 2, addRows: true, fields: [{ type: "string", name: "a", label: "A", required: true, default: "new" }] })])
    await settled(form)
    await waitUntil(() => cells(form).length == 3, "loads the second page")
    expect(form.value?.t, "displaying is not a change").to.be.undefined
    expect(cells(form)).to.deep.equal(["banana", "Apple", "cherry"])
    await accessible(form)
    type(find(form, "t.changes.2.a").querySelector("input")!, "Pear")
    await settled(form)
    expect(form.value.t).to.deep.equal({ changes: { 2: { id: "2", a: "Pear", n: 9 } } })
    button(form, ".fs-remove")[0].click()
    await settled(form)
    button(form, ".fs-add")[0].click()
    await settled(form)
    expect(form.value.t).to.deep.equal({ data: [{ a: "new" }], changes: { 2: { id: "2", a: "Pear", n: 9 } }, removed: ["1"] })
    expect(cells(form), "new rows come first").to.deep.equal(["new", "Pear", "cherry"])
    expect(form.reportValidity()).to.be.true
    type(find(form, "t.changes.3.a").querySelector("input")!, "")
    await settled(form)
    const errors = record(form, "invalid")
    expect(form.reportValidity()).to.be.false
    await settled(form)
    expect([...errors[0].keys()]).to.deep.equal(["t.changes.3.a"])
  })

  it("keeps columns visible while it is scrolled", async () => {
    const layout = { xs: { formatter: "table", fixedColumns: 1, columns: ["a", "n"].map(field => ({ field, visible: true, width: { selection: "minmax", value: { minWidth: 400, minWidthUnit: "px" } } })) } }
    const form = await createForm([table({ layout })], { t: { data: data() } })
    form.style.cssText = "display:block;width:500px"
    await settled(form)
    const box = find(form, "t").querySelector(".results")!, cell = box.querySelector(".row .fixed")!
    const left = cell.getBoundingClientRect().left
    box.scrollLeft = 200
    expect(box.scrollLeft).to.equal(200)
    expect(cell.getBoundingClientRect().left).to.equal(left)
    await accessible(form)
  })
})
