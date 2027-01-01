import "@formsey/fields-native";
import { getLibrary } from "@formsey/core";
import { expect } from "@open-wc/testing";
import { createForm } from "../../formsey-fields-native/test/helpers";
import { testLibrary } from "../../formsey-fields-native/test/library-tests";
import "../index";

const component = (field: Element) => field.querySelector<any>("md-filled-text-field, md-filled-select, md-checkbox, md-switch, md-slider")

testLibrary({
  library: "material",
  enter(field, value) {
    const radios = [...field.querySelectorAll<any>("md-radio")]
    if (radios.length) {
      radios.find(radio => radio.value === value).click()
      return
    }
    const element = component(field)
    if (typeof value == "boolean") {
      element.click()
    } else if (element.localName == "md-filled-select") {
      element.select(value)
      element.dispatchEvent(new Event("input", { bubbles: true, composed: true }))
      element.dispatchEvent(new Event("change", { bubbles: true }))
    } else {
      const input = element.shadowRoot.querySelector("input, textarea")
      input.value = value
      input.dispatchEvent(new InputEvent("input", { bubbles: true, composed: true }))
      input.dispatchEvent(new Event("change", { bubbles: true }))
    }
  },
  shown(field) {
    const radios = [...field.querySelectorAll<any>("md-radio")]
    if (radios.length) {
      return radios.find(radio => radio.checked)?.value
    }
    const element = component(field)
    switch (element.localName) {
      case "md-switch": return element.selected
      case "md-checkbox": return element.checked
      default: return element.type == "number" ? +element.value : element.value
    }
  }
})

describe("material: theme", () => {
  const color = (form: Element) => getComputedStyle(form.querySelector("formsey-styled-form-material")!.shadowRoot!.querySelector(".themed")!).getPropertyValue("--md-sys-color-primary").trim()

  it("supports light, dark, custom and none", async () => {
    const create = (theme?: any) => createForm([{ type: "string", name: "s", label: "S" }], undefined, "material", theme && { theme })
    expect(color(await create())).to.equal("#6750a4")
    expect(color(await create({ selected: "dark" }))).to.equal("#d0bcff")
    expect(color(await create({ selected: "custom", custom: { "--md-sys-color-primary": "#123456" } }))).to.equal("#123456")
    expect(color(await create({ selected: "none" }))).to.equal("")
  })

  it("settings of Formsey are stronger than the defaults", async () => {
    const form = await createForm([{ type: "string", name: "s", label: "S" }], undefined, "material", { theme: { selected: "custom", custom: { "--formsey-border-radius": "11px", "--formsey-space-wide": "20px" } } })
    const root = form.querySelector("formsey-styled-form-material")!.shadowRoot!, style = getComputedStyle(root.querySelector(".themed")!)
    expect([style.getPropertyValue("--formsey-border-radius").trim(), style.getPropertyValue("--formsey-space-wide").trim(), style.getPropertyValue("--formsey-space-narrow").trim()]).to.deep.equal(["11px", "20px", "8px"])
    const background = root.querySelector("md-filled-text-field")!.shadowRoot!.querySelector("md-filled-field")!.shadowRoot!.querySelector(".background")!
    expect(getComputedStyle(background).borderRadius).to.equal("11px 11px 0px 0px")
  })

  it("settings editor produces the format the form understands", async () => {
    const form = await createForm([getLibrary("material").settingsEditor as any], { theme: { selected: "custom", custom: { "--md-sys-color-primary": "#123456" } } })
    expect(form.findField("theme.custom.--md-sys-color-primary")?.value).to.equal("#123456")
  })
})

describe("material: fields", () => {
  const options = [{ label: "Red", value: "red" }, { label: "Green", value: "green" }]

  it("renders select and range with the components of Material", async () => {
    const form = await createForm([{ type: "select", name: "s", label: "S", options }, { type: "range", name: "r", label: "R" }], { s: "green", r: 30 }, "material")
    expect(form.findField("s")!.querySelector<any>("md-filled-select").value).to.equal("green")
    expect(form.findField("r")!.querySelector<any>("md-slider").value).to.equal(30)
  })

  it("uses the native list for what the menu of Material cannot do", async () => {
    const form = await createForm([{ type: "list", name: "l", label: "L", multiselect: true, options }], { l: ["red"] }, "material")
    expect(form.findField("l")!.querySelector("md-filled-select")).to.equal(null)
  })
})

describe("material: change of the library at runtime", () => {
  it("keeps the value, the errors, cleared defaults and the selected tab", async () => {
    const form = await createForm([
      { type: "string", name: "required", label: "Required", required: true },
      { type: "string", name: "cleared", label: "Cleared", default: "default" },
      { type: "string", name: "text", label: "Text" },
      {
        type: "tabs", name: "tabs", selections: [
          { label: "A", value: "a", name: "a", fields: [{ type: "string", name: "x", label: "X" }] },
          { label: "B", value: "b", name: "b", fields: [{ type: "string", name: "y", label: "Y" }] }
        ]
      } as any
    ], { text: "Text" }, "native")
    const field = (path: string) => form.findField(path) as any
    const settled = async () => {
      for (let i = 0; i < 4; i++) {
        await form.updateComplete
        await new Promise(resolve => setTimeout(resolve, 20))
      }
    }
    field("cleared").commit(undefined)
    field("tabs").selectedIndex = 1
    form.reportValidity()
    await settled()
    for (const name of ["material", "native", "material"]) {
      form.library = getLibrary(name)
      await settled()
      expect(field("required").localName).to.equal(name == "native" ? "formsey-string" : "formsey-string-material")
      expect(field("text").value).to.equal("Text")
      expect(field("cleared").value).to.equal(undefined)
      expect(field("required").error?.validityMessage).to.be.a("string")
      expect(field("tabs").selectedIndex).to.equal(1)
    }
  })
})
