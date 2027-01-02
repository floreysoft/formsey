import { aTimeout, expect, fixture, html } from "@open-wc/testing";
import { Form, get, set } from "@formsey/core/Form";
import { area, resolve } from "@formsey/core/Registry";
import "../index";

const DEFINITION = {
  type: "form",
  fields: [
    { type: "string", name: "firstName", label: "First name", required: true },
    { type: "string", name: "lastName", label: "Last name" },
    {
      type: "form", name: "address", fields: [
        { type: "string", name: "city", label: "City" }
      ]
    }
  ]
}

/** Collects elements across the shadow root of the styled form. */
function inputs(form: Form): HTMLInputElement[] {
  const styledForm = form.querySelector("formsey-styled-form")!
  return [...styledForm.shadowRoot!.querySelectorAll("input")]
}

async function createForm(value?: object): Promise<Form> {
  const form = await fixture<Form>(html`<formsey-form .definition=${structuredClone(DEFINITION)} .value=${value}></formsey-form>`)
  // Nested fields render in their own update cycles
  await aTimeout(50)
  return form
}

describe("path helpers", () => {
  const data = { person: { name: "Ada", tags: ["a", "b"] } }

  it("get() reads nested and indexed paths", () => {
    expect(get(data, "person.name")).to.equal("Ada")
    expect(get(data, "person.tags[1]")).to.equal("b")
    expect(get(data, "person.missing")).to.be.undefined
  })

  it("set() writes nested and indexed paths", () => {
    const copy = structuredClone(data)
    set(copy, "person.name", "Grace")
    set(copy, "person.tags[0]", "x")
    expect(copy).to.deep.equal({ person: { name: "Grace", tags: ["x", "b"] } })
  })

  it("resolve() behaves like get()", () => {
    expect(resolve(data, "person.tags[0]")).to.equal("a")
  })

  it("area() derives grid area names for unnamed fields", () => {
    const fields = [{ type: "title" }, { type: "string", name: "a" }, { type: "title" }]
    expect(area(fields[1], fields)).to.equal("a")
    expect(area(fields[0], fields)).to.equal("title0")
    expect(area(fields[2], fields)).to.equal("title1")
  })
})

describe("<formsey-form>", () => {
  it("follows the defaults of a definition that is changed, but keeps other values", async () => {
    const define = (value: unknown, text?: string, name?: string) => ({ type: "form", fields: [{ type: "progress", name, default: value }, { type: "string", name: "a", default: text }, { type: "string", name: "b", default: text }] })
    for (const name of ["done", undefined]) {
      const form = await fixture<Form>(html`<formsey-form .definition=${define(undefined, undefined, name)} .value=${{ b: "x" }}></formsey-form>`)
      const bar = () => form.querySelector("formsey-styled-form")!.shadowRoot!.querySelector<any>("formsey-progress")
      const show = async (value: unknown, text?: string) => {
        form.definition = define(value, text, name) as any
        await aTimeout(50)
        return [bar().value, form.value.a, form.value.b]
      }
      expect(await show(0.2, "x")).to.deep.equal([0.2, "x", "x"])
      expect(await show(0.25, "xy"), "the application has set b").to.deep.equal([0.25, "xy", "x"])
      expect(await show(undefined)).to.deep.equal([undefined, undefined, "x"])
      expect(await show(0.5, "z")).to.deep.equal([0.5, "z", "x"])
      const input = inputs(form)[0]
      input.value = "zz"
      input.dispatchEvent(new Event("input", { bubbles: true, composed: true }))
      input.value = "z"
      input.dispatchEvent(new Event("input", { bubbles: true, composed: true }))
      expect(await show(0.6, "new"), "the user has entered a").to.deep.equal([0.6, "z", "x"])
    }
  })

  it("ignores the native events of controls in templates", async () => {
    const form = await fixture<Form>(html`<formsey-form .definition=${{ type: "form", fields: [{ type: "string", name: "a" }, { type: "template", default: html`<input class="own">` }] }} .value=${{ a: "x" }}></formsey-form>`)
    await aTimeout(50)
    const seen: string[] = [], own = inputs(form).find(input => input.className == "own")!
    for (const type of ["input", "change"]) {
      form.addEventListener(type, e => seen.push(e.type))
      own.dispatchEvent(new Event(type, { bubbles: true, composed: true }))
    }
    expect(form.value).to.deep.equal({ a: "x" })
    expect(seen).to.deep.equal([])
  })

  it("ignores the events of components in templates that have no name", async () => {
    const own = { type: "template", default: html`<div class="own"></div>` }
    for (const field of [own, { type: "form", fields: [own] }]) {
      const form = await fixture<Form>(html`<formsey-form .definition=${{ type: "form", fields: [{ type: "string", name: "a" }, field] }} .value=${{ a: "x" }}></formsey-form>`)
      await aTimeout(50)
      const seen: string[] = [], component = form.querySelector("formsey-styled-form")!.shadowRoot!.querySelector(".own")!
      for (const type of ["input", "change"]) {
        form.addEventListener(type, e => seen.push(e.type))
        component.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true, detail: { value: 5 } }))
        component.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true }))
      }
      expect(form.value).to.deep.equal({ a: "x" })
      expect(seen).to.deep.equal([])
    }
  })

  it("takes over the value of a field without a name", async () => {
    const list = await fixture<Form>(html`<formsey-form anonymous .definition=${{ type: "repeatingSection", fields: [{ type: "string", name: "a" }] }} .value=${[{ a: "1" }, { a: "2" }]}></formsey-form>`)
    await aTimeout(50)
    list.querySelector("formsey-styled-form")!.shadowRoot!.querySelector<HTMLElement>(".fs-remove")!.click()
    expect(list.value).to.deep.equal([{ a: "2" }])
    const text = await fixture<Form>(html`<formsey-form .definition=${{ type: "string" }}></formsey-form>`)
    await aTimeout(50)
    const input = inputs(text)[0]
    input.value = "x"
    input.dispatchEvent(new Event("input", { bubbles: true, composed: true }))
    expect(text.value).to.equal("x")
  })

  it("renders all fields of the definition, including nested forms", async () => {
    const form = await createForm()
    expect(inputs(form).length).to.equal(3)
  })

  it("passes values down to the fields", async () => {
    const form = await createForm({ firstName: "Ada", address: { city: "London" } })
    expect(inputs(form).map(input => input.value)).to.deep.equal(["Ada", "", "London"])
  })

  it("fires load once the definition has been rendered", async () => {
    const form = document.createElement("formsey-form") as Form
    let loaded = 0
    form.addEventListener("load", () => loaded++)
    document.body.append(form)
    form.definition = structuredClone(DEFINITION)
    await aTimeout(50)
    form.remove()
    expect(loaded).to.equal(1)
  })

  it("merges field changes into the form value and reports the path", async () => {
    const form = await createForm({ firstName: "Ada" })
    let detail: any
    form.addEventListener("change", e => detail = (e as unknown as CustomEvent).detail)
    const city = inputs(form)[2]
    city.value = "London"
    city.dispatchEvent(new Event("change", { bubbles: true }))
    expect(detail.name).to.equal("address.city")
    expect(form.value).to.deep.equal({ firstName: "Ada", address: { city: "London" } })
  })

  it("getValue() / setValue() address values by path", async () => {
    const form = await createForm({ address: { city: "London" } })
    expect(form.getValue("address.city")).to.equal("London")
    form.setValue("address.city", "Paris")
    await aTimeout(50)
    expect(inputs(form)[2].value).to.equal("Paris")
  })

  it("collects validation errors by field path", async () => {
    const form = await createForm()
    let errors: Map<string, any> | undefined
    form.addEventListener("invalid", e => errors = (e as unknown as CustomEvent).detail)
    form.reportValidity()
    await aTimeout(50)
    expect(errors).to.exist
    expect([...errors!.keys()]).to.deep.equal(["firstName"])
  })
})
