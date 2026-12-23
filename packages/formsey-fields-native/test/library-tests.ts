import type { Field, Form } from "@formsey/core";
import { expect } from "@open-wc/testing";
import { accessible, createForm, find, OPTIONS, record, settled } from "./helpers";

/** What the tests have to know about the components of a library. */
export interface Adapter {
  library: string
  /** Simulates the input of a user. */
  enter(field: Field<any, any>, value: any): void | Promise<void>
  /** The value displayed by the component. */
  shown(field: Field<any, any>): any
}

const FIELDS: { [type: string]: { definition?: any, value: any } } = {
  string: { value: "Ada" },
  text: { value: "Ada" },
  email: { value: "ada@example.com" },
  password: { value: "secret" },
  phone: { value: "+49 30 1234" },
  search: { value: "query" },
  url: { value: "https://example.com" },
  number: { value: 3 },
  date: { value: "2026-12-24" },
  datetime: { value: "2026-12-24T18:00" },
  month: { value: "2026-12" },
  time: { value: "18:00" },
  week: { value: "2026-W52" },
  color: { value: "#ff0000" },
  checkbox: { definition: { controlLabel: "I agree" }, value: true },
  switch: { definition: { controlLabel: "Enabled" }, value: true },
  multipleChoice: { definition: { options: OPTIONS }, value: "red" },
  list: { definition: { options: OPTIONS }, value: "red" }
}

/** Runs the same tests for the fields of a library that is based on third party components. */
export function testLibrary({ library, enter, shown }: Adapter) {
  for (const [name, { definition, value }] of Object.entries(FIELDS)) {
    describe(`${library}: field type ${name}`, () => {
      const create = (options = {}, initial?: any) => createForm([{ type: name, name: "f", label: "Label", helpText: "Help", ...definition, ...options }], initial === undefined ? undefined : { f: initial }, library)

      it("uses a component of the library, shows the value and is accessible", async () => {
        const form = await create({}, value)
        const field = find(form, "f")
        expect(field.localName).to.match(new RegExp(`-${library}$`))
        expect(shown(field)).to.equal(value)
        await accessible(form)
      })

      it("takes over a new value", async () => {
        const form = await create()
        form.value = { f: value }
        await settled(form)
        expect(shown(find(form, "f"))).to.equal(value)
      })

      it("reports the input of the user", async () => {
        const form = await create()
        const changes = record(form, "change")
        await enter(find(form, "f"), value)
        await settled(form)
        expect(changes).to.deep.equal([{ name: "f", value: { f: value } }])
      })

      it("is validated, shows the message and is valid with a value", async () => {
        const form = await create({ required: true, customValidity: "Mine" })
        expect(form.reportValidity()).to.be.false
        await settled(form)
        expect(form.errors!.get("f")!.validityMessage).to.equal("Mine")
        await accessible(form)
        form.value = { f: value }
        await settled(form)
        expect(form.reportValidity()).to.be.true
      })

      it("is not validated while it is disabled", async () => {
        const form = await create({ required: true, disabled: true })
        expect(form.checkValidity()).to.be.true
      })

      it("can be focused", async () => {
        const form = await create()
        expect(form.focusField("f")).to.be.true
        const root = form.querySelector(`formsey-styled-form-${library}`)!.shadowRoot!
        expect(find(form, "f").contains(root.activeElement)).to.be.true
      })
    })
  }

  describe(`${library}: containers`, () => {
    let form: Form

    beforeEach(async () => {
      form = await createForm([
        { type: "checkboxes", name: "c", label: "Checkboxes", options: OPTIONS, other: true },
        { type: "list", name: "l", label: "List", options: OPTIONS, multiselect: true },
        { type: "tree", name: "t", label: "Tree", items: [{ id: "a", label: "A" }] },
        { type: "table", mode: "readonly", selectable: true, name: "x", label: "Records", items: [{ id: "a", label: "A" }] },
        { type: "form", name: "nested", fields: [{ type: "string", name: "s", label: "S", required: true }] },
        { type: "button", name: "send", text: "Send", buttonType: "submit" }
      ], { c: ["red"], l: ["red", "blue"] }, library)
    })

    it("uses native fields where the library has none", async () => {
      expect(find(form, "c").querySelectorAll(`formsey-checkbox-${library}`).length).to.equal(4)
      expect(find(form, "l").localName).to.equal("formsey-list")
      for (const [path, item] of [["t", ".node"], ["x", ".row"]]) {
        find(form, path).querySelector<HTMLElement>(item)!.click()
        await settled(form)
      }
      expect([form.value.t, form.value.x]).to.deep.equal(["a", { selections: ["a"] }])
      await accessible(form)
    })

    it("submits valid forms", async () => {
      const submits = record(form, "submit")
      const send = () => (<any>find(form, "send")).button.click()
      send()
      await settled(form)
      expect(submits.length).to.equal(0)
      await enter(find(form, "nested.s"), "x")
      await settled(form)
      send()
      expect(submits.length).to.equal(1)
      expect(submits[0].value.nested).to.deep.equal({ s: "x" })
    })
  })
}
