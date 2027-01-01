import "@formsey/fields-native";
import { getLibrary } from "@formsey/core";
import { expect } from "@open-wc/testing";
import { accessible, createForm, press, query, settled } from "../../formsey-fields-native/test/helpers";
import { testLibrary } from "../../formsey-fields-native/test/library-tests";
import "../index";

const component = (field: Element) => field.querySelector<any>("[id$=-control], vaadin-checkbox, vaadin-switch")

testLibrary({
  library: "vaadin",
  async enter(field, value) {
    const radios = [...field.querySelectorAll<any>("vaadin-radio-button")]
    if (radios.length) {
      radios.find(radio => radio.value === value).click()
      return
    }
    const element = component(field)
    if (typeof value == "boolean") {
      element.click()
    } else if (["vaadin-combo-box", "vaadin-date-picker", "vaadin-time-picker", "vaadin-date-time-picker"].includes(element.localName)) {
      element.value = value
      element.dispatchEvent(new CustomEvent("change", { bubbles: true }))
    } else {
      const input = element.inputElement
      input.value = value
      input.dispatchEvent(new InputEvent("input", { bubbles: true, composed: true }))
      input.dispatchEvent(new Event("change", { bubbles: true }))
      if (element.localName == "vaadin-number-field") {
        // Commits its value with Enter or when it loses the focus
        press(input, "Enter")
      }
    }
  },
  shown(field) {
    const radios = [...field.querySelectorAll<any>("vaadin-radio-button")]
    if (radios.length) {
      return radios.find(radio => radio.checked)?.value
    }
    const element = component(field)
    switch (element.localName) {
      case "vaadin-checkbox":
      case "vaadin-switch": return element.checked
      case "vaadin-number-field": return +element.value
      default: return element.value
    }
  }
})

describe("vaadin: table", () => {
  it("has search fields that fit into the header", async () => {
    const columns = ["name", "owner"].map(field => ({ field, visible: true, searchable: true }))
    const form = await createForm([{ type: "table", mode: "readonly", name: "x", items: [{ id: "a", name: "One", owner: "Ada" }], fields: [{ type: "label", name: "name", label: "Name" }, { type: "label", name: "owner", label: "Owner" }], layout: { xs: { formatter: "table", columns } } }], undefined, "vaadin")
    query(form, "x", ".fs-search").click()
    await settled(form)
    const box = (selector: string) => query(form, "x", selector).getBoundingClientRect()
    expect(box(".filters input").right).to.be.at.most(box(".fs-close").left)
    expect(box(".fs-close").right).to.be.at.most(box(".filters").right)
    expect(box(".filters input").bottom).to.be.at.most(box(".head").bottom)
  })
})

describe("vaadin: multipleChoice", () => {
  it("options have descriptions and icons", async () => {
    const options = [{ label: "Upload", value: "upload", description: "Stores the document", icon: "Plus" }, { label: "Print", value: "print" }]
    const form = await createForm([{ type: "multipleChoice", name: "m", label: "Action", options }], { m: "print" }, "vaadin")
    const radios = [...form.findField("m")!.querySelectorAll<any>("vaadin-radio-button")]
    expect(radios.map(radio => radio.querySelectorAll("label").length)).to.deep.equal([1, 1])
    expect(radios.map(radio => radio.querySelector("label").textContent)).to.deep.equal(["Upload Stores the document", "Print"])
    expect(radios.map(radio => radio.querySelectorAll(".oi svg").length)).to.deep.equal([1, 0])
    query(form, "m", ".od").click()
    await settled(form)
    expect(form.value).to.deep.equal({ m: "upload" })
    await accessible(form)
  })
})

describe("vaadin: switch", () => {
  it("is a switch, also for screen readers", async () => {
    const form = await createForm([{ type: "switch", name: "s", controlLabel: "Enabled" }], { s: true }, "vaadin")
    expect(query(form, "s", "vaadin-switch input").getAttribute("role")).to.equal("switch")
    expect(form.findField("s")!.querySelector("vaadin-checkbox")).to.be.null
  })
})

describe("vaadin: currency, locale and timezone", () => {
  const box = (form: Awaited<ReturnType<typeof createForm>>) => form.findField("f")!.querySelector<any>("vaadin-combo-box")
  for (const [type, value, label] of [["currency", "EUR", "Euro"], ["locale", "de", "German"], ["timezone", "Europe/Berlin", "Europe/Berlin"]]) {
    const create = (options = {}, initial?: string) => createForm([{ type, name: "f", label: "Label", ...options }], initial ? { f: initial } : undefined, "vaadin")

    it(`${type}: shows the name of the value and is accessible`, async () => {
      const form = await create({}, value)
      expect(box(form).inputElement.value).to.contain(label)
      await accessible(form)
    })

    it(`${type}: shows a value it does not know until another one is chosen`, async () => {
      const form = await create({}, "Nowhere")
      expect([box(form).inputElement.value, form.value]).to.deep.equal(["Nowhere", { f: "Nowhere" }])
      box(form).value = value
      box(form).dispatchEvent(new CustomEvent("change", { bubbles: true }))
      await settled(form)
      expect(form.value).to.deep.equal({ f: value })
      expect(box(form).inputElement.value).to.contain(label)
      expect(box(form).items.some((item: any) => item.value == "Nowhere")).to.be.false
    })

    it(`${type}: can be required and locked`, async () => {
      expect((await create({ required: true })).reportValidity()).to.be.false
      expect(box(await create({ disabled: true }, value)).disabled).to.be.true
    })

    it(`${type}: does not get a new list as long as nothing has changed`, async () => {
      const form = await create(), { items } = box(form);
      (form.findField("f") as any).requestUpdate()
      await settled(form)
      expect(box(form).items).to.equal(items)
    })
  }
})

describe("vaadin: settings", () => {
  it("of Formsey are stronger than the defaults", async () => {
    const form = await createForm([{ type: "string", name: "s", label: "S" }], undefined, "vaadin", { theme: "light", light: { "--formsey-bg-1": "rgb(1, 2, 3)", "--formsey-error-layout": "pill" } })
    const style = getComputedStyle(form.querySelector("formsey-styled-form-vaadin")!.shadowRoot!.querySelector(".themed")!)
    expect([style.getPropertyValue("--formsey-bg-1").trim(), style.getPropertyValue("--formsey-error-layout").trim()]).to.deep.equal(["rgb(1, 2, 3)", "pill"])
  })

  it("reads the custom properties of both modes", () => {
    const settings = getLibrary("vaadin").onSettingsChanged!({ theme: "dark", lumoTheme: "html { --lumo-a: url(http://x/y); --lumo-b: 1px }\n[theme~=dark] { --lumo-a: red; color: blue }" })
    expect(settings).to.deep.equal({ theme: "dark", light: { "--lumo-a": "url(http://x/y)", "--lumo-b": "1px" }, dark: { "--lumo-a": "red" } })
  })

  it("accepts anything else without a change", () => {
    expect(getLibrary("vaadin").onSettingsChanged!({ theme: "light", lumoTheme: "nonsense" })).to.deep.equal({ theme: "light" })
    expect(getLibrary("vaadin").onSettingsChanged!({ theme: "light" })).to.deep.equal({ theme: "light" })
  })
})
