import "@formsey/fields-native";
import { getLibrary } from "@formsey/core";
import { expect } from "@open-wc/testing";
import { createForm } from "../../formsey-fields-native/test/helpers";
import { testLibrary } from "../../formsey-fields-native/test/library-tests";
import "../index";

const component = (field: Element) => field.querySelector<any>("md-filled-text-field, md-filled-select, md-checkbox, md-switch")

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

  it("settings editor produces the format the form understands", async () => {
    const form = await createForm([getLibrary("material").settingsEditor as any], { theme: { selected: "custom", custom: { "--md-sys-color-primary": "#123456" } } })
    expect(form.findField("theme.custom.--md-sys-color-primary")?.value).to.equal("#123456")
  })
})
