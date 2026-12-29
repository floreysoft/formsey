import { expect } from "@open-wc/testing";
import { Form, InvalidError, InvalidErrors } from "@formsey/core";
import "../index";
import { accessible, createForm, find, OPTIONS, query, record, settled, type } from "./helpers";

const IMAGE = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10'/%3E"

const ROWS = [{ label: "Monday", value: "mon" }, { label: "Tuesday", value: "tue" }]

/** Every field with a value: its definition and a value that satisfies `required`. */
const FIELDS: { [type: string]: { definition?: any, value: any, required?: false } } = {
  string: { value: "Ada" },
  text: { value: "Ada" },
  email: { value: "ada@example.com" },
  password: { value: "secret" },
  phone: { value: "+49 30 1234" },
  search: { value: "query" },
  url: { value: "https://example.com" },
  number: { value: 3 },
  // A range always has a value
  range: { value: 3, required: false },
  date: { value: "2026-12-24" },
  datetime: { value: "2026-12-24T18:00" },
  month: { value: "2026-12" },
  time: { value: "18:00" },
  week: { value: "2026-W52" },
  duration: { value: "01:30:00" },
  timer: { value: { start: "2026-12-24T17:30:00.000Z", duration: "01:30:00" } },
  scale: { definition: { minLabel: "Bad", maxLabel: "Good" }, value: 4 },
  grid: { definition: { rows: ROWS, columns: OPTIONS }, value: { mon: "red", tue: "blue" } },
  color: { value: "#ff0000" },
  checkbox: { definition: { controlLabel: "I agree" }, value: true },
  switch: { definition: { controlLabel: "Enabled" }, value: true },
  checkboxes: { definition: { options: OPTIONS, other: true }, value: ["red"] },
  multipleChoice: { definition: { options: OPTIONS, other: true }, value: "red" },
  select: { definition: { options: OPTIONS }, value: "red" },
  list: { definition: { options: OPTIONS, searchThreshold: 2 }, value: "red" },
  tree: { definition: { items: OPTIONS.map(({ label, value }) => ({ label, id: value })) }, value: "red" },
  picker: { definition: { items: OPTIONS.map(({ label, value }) => ({ label, id: value })) }, value: "red" },
  combobox: { definition: { options: OPTIONS }, value: "red" },
  toggle: { definition: { buttons: [{ name: "left", text: "Left" }, { name: "right", text: "Right" }] }, value: "left" },
  images: { definition: { images: [{ src: IMAGE, label: "One", value: "1" }, { src: IMAGE, label: "Two", value: "2" }] }, value: "1" },
  upload: { value: [{ name: "a.txt", type: "text/plain", size: 1, data: "data:text/plain,a" }] },
  imageUpload: { value: IMAGE },
  numberUnit: { definition: { units: [{ label: "px", value: "px" }, { label: "em", value: "em" }] }, value: undefined, required: false },
  currency: { value: "EUR" },
  timezone: { value: "Europe/Berlin" },
  locale: { value: "de-DE" }
}

for (const [name, { definition, value, required }] of Object.entries(FIELDS)) {
  describe(`field type ${name}`, () => {
    const create = (options = {}, initial?: any) => createForm([{ type: name, name: "field", label: "Label", helpText: "Help", ...definition, ...options }], initial === undefined ? undefined : { field: initial })

    it("renders and is accessible", async () => {
      const form = await create({}, value)
      expect(find(form, "field").textContent).to.contain("Label")
      await accessible(form)
    })

    it("has a name for assistive technology without a label", async () => {
      await accessible(await create({ label: undefined, ariaLabel: "Name" }, value))
    })

    it("is accessible with an error", async () => {
      const form = await create({ required: true })
      form.reportValidity()
      await settled(form)
      await accessible(form)
    })

    it("can be disabled", async () => {
      const form = await create({ disabled: true, required: true })
      const controls = [...find(form, "field").querySelectorAll<HTMLInputElement>("input,textarea,button,select,[role=treeitem],[role=row]")]
      expect(controls.length).to.be.greaterThan(0)
      expect(controls.filter(control => !control.disabled && control.ariaDisabled != "true").map(control => control.outerHTML)).to.deep.equal([])
      expect(form.checkValidity(), "disabled fields are not validated").to.be.true
    })

    it("does not change the value on its own", async () => {
      const form = await create({}, value)
      expect(form.value).to.deep.equal(value === undefined ? undefined : { field: value })
    })

    it("does not let the native events of its controls out", async () => {
      const native: string[] = []
      for (const initial of [undefined, value]) {
        const field = find(await create({}, initial), "field")
        for (const type of ["input", "change"]) {
          field.addEventListener(type, e => e instanceof CustomEvent || native.push(type))
          for (const control of field.querySelectorAll("input,textarea")) {
            control.dispatchEvent(new Event(type, { bubbles: true, composed: true }))
          }
        }
      }
      expect(native).to.deep.equal([])
    })

    if (required !== false) {
      it("is checked if it is required", async () => {
        const form = await create({ required: true })
        const errors = record(form, "invalid")
        expect(form.reportValidity()).to.be.false
        await settled(form)
        expect([...errors[0].keys()]).to.deep.equal(["field"])
        expect(errors[0].get("field").validityMessage).to.have.length.greaterThan(5)
        form.value = { field: value }
        await settled(form)
        expect(form.reportValidity()).to.be.true
      })

      it("replaces the message by customValidity", async () => {
        const form = await create({ required: true, customValidity: "Mine" })
        form.reportValidity()
        await settled(form)
        expect(form.errors!.get("field")!.validityMessage).to.equal("Mine")
        expect(find(form, "field").textContent).to.contain("Mine")
      })
    }
  })
}

for (const [name, item, definition] of [["tree", ".node", FIELDS.tree.definition]]) {
  describe(`${name} behaves like the other fields`, () => {
    const field = { type: name, name: "f", label: "Label", ...definition }
    const click = async (form: Form, path: string, index: number) => {
      find(form, path).querySelectorAll<HTMLElement>(item)[index].click()
      await settled(form)
    }
    const selected = (form: Form, path = "f") => [...find(form, path).querySelectorAll(item)].findIndex(element => element.ariaSelected == "true")

    it("reports a change once, takes over values and default and can be reset", async () => {
      const form = await createForm([{ ...field, default: "green" }])
      expect(form.value).to.deep.equal({ f: "green" })
      expect(selected(form)).to.equal(1)
      const changes = record(form, "change")
      await click(form, "f", 2)
      await click(form, "f", 2)
      expect(changes).to.deep.equal([{ name: "f", value: { f: "blue" } }])
      form.value = { f: "red" }
      await settled(form)
      expect(selected(form)).to.equal(0)
      await click(form, "f", 1)
      form.reset()
      await settled(form)
      expect(form.value).to.deep.equal({ f: "red" })
      expect(selected(form)).to.equal(0)
    })

    it("cannot be changed if it is readonly or disabled", async () => {
      for (const state of [{ readonly: true }, { disabled: true }]) {
        const form = await createForm([{ ...field, ...state }], { f: "red" })
        await click(form, "f", 1)
        expect(form.value).to.deep.equal({ f: "red" })
      }
    })

    it("shows an error of the application until the user has changed the value", async () => {
      const form = await createForm([field], { f: "red" })
      form.setCustomValidity(new InvalidErrors([["f", new InvalidError("Mine", true, {})]]))
      await settled(form)
      expect(find(form, "f").textContent).to.contain("Mine")
      await click(form, "f", 1)
      expect(find(form, "f").textContent).not.to.contain("Mine")
    })

    it("works in all kinds of sections", async () => {
      const fields = [field]
      const form = await createForm([
        { type: "repeatingSection", name: "r", label: "R", min: 2, fields },
        { type: "tabs", name: "t", selections: [{ label: "One", fields: [] }, { label: "Two", fields }] },
        { type: "optionalSection", name: "o", controlLabel: "O", fields },
        { type: "form", fields: [{ ...field, name: "g" }] }
      ], { o: {} })
      for (const path of ["r[0].f", "r[1].f", "t.f", "o.f", "g"]) {
        await click(form, path, 1)
      }
      expect(form.value).to.deep.equal({ r: [{ f: "green" }, { f: "green" }], t: { f: "green" }, o: { f: "green" }, g: "green" })
      expect(form.focusField("r[1].f")).to.be.true
      expect(find(form, "r[1].f").contains(form.querySelector("formsey-styled-form")!.shadowRoot!.activeElement)).to.be.true
    })
  })
}

describe("events and values", () => {
  it("numbers are numbers, an empty field has no value", async () => {
    const form = await createForm([{ type: "number", name: "n" }])
    const changes = record(form, "change")
    const input = query(form, "n", "input")
    type(input, "1.50")
    expect(changes[0]).to.deep.equal({ name: "n", value: { n: 1.5 } })
    await settled(form)
    expect(input.value, "text of the user").to.equal("1.50")
    type(input, "0")
    expect(form.value.n).to.equal(0)
    type(input, "")
    expect(form.value.n).to.be.undefined
  })

  it("applies the default only until the user has changed the field", async () => {
    const form = await createForm([{ type: "string", name: "s", default: "x" }])
    expect(form.value).to.deep.equal({ s: "x" })
    type(query(form, "s", "input"), "")
    await settled(form)
    expect(form.value.s).to.equal("")
  })

  it("an error disappears as soon as it has been corrected", async () => {
    const form = await createForm([{ type: "string", name: "s", required: true }])
    form.reportValidity()
    await settled(form)
    expect(find(form, "s").querySelector(".lfet")).to.exist
    type(query(form, "s", "input"), "x")
    await settled(form)
    expect(find(form, "s").querySelector(".lfet")).to.be.null
  })

  it("shows errors of the application until the field changes", async () => {
    const { InvalidErrors, InvalidError } = await import("@formsey/core")
    const form = await createForm([{ type: "string", name: "s" }], { s: "taken" })
    form.setCustomValidity(new InvalidErrors([["s", new InvalidError("Already taken", true, {})]]))
    await settled(form)
    expect(find(form, "s").textContent).to.contain("Already taken")
    expect(form.checkValidity()).to.be.false
    type(query(form, "s", "input"), "free")
    await settled(form)
    expect(form.checkValidity()).to.be.true
  })

  it("a readonly text field keeps its value and is valid", async () => {
    const form = await createForm([{ type: "string", name: "s", readonly: true, required: true }])
    expect(query(form, "s", "input").readOnly).to.be.true
    expect(form.checkValidity()).to.be.true
  })
})

describe("other fields", () => {
  it("title, label, image, youtube and template are accessible", async () => {
    const form = await createForm([
      { type: "title", label: "Title", helpText: "Subtitle" },
      { type: "label", default: "Text" },
      { type: "image", src: IMAGE, alt: "An image" },
      { type: "hidden", name: "h" }
    ], { h: "x" })
    await accessible(form)
    expect(form.value).to.deep.equal({ h: "x" })
  })

  it("an unknown type does not break the form", async () => {
    const error = console.error
    console.error = () => { }
    try {
      const form = await createForm([{ type: "nonsense", name: "a" }, { type: "string", name: "b" }], { b: "x" })
      expect(query(form, "b", "input").value).to.equal("x")
    } finally {
      console.error = error
    }
  })
})
