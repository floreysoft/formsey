import "@formsey/fields-native";
import { getLibrary } from "@formsey/core";
import { expect } from "@open-wc/testing";
import { press } from "../../formsey-fields-native/test/helpers";
import { testLibrary } from "../../formsey-fields-native/test/library-tests";
import "../index";

const component = (field: Element) => field.querySelector<any>("[id$=-control], vaadin-checkbox")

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
    } else if (["vaadin-combo-box", "vaadin-date-picker"].includes(element.localName)) {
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
      case "vaadin-checkbox": return element.checked
      case "vaadin-number-field": return +element.value
      default: return element.value
    }
  }
})

describe("vaadin: settings", () => {
  it("reads the custom properties of both modes", () => {
    const settings = getLibrary("vaadin").onSettingsChanged!({ theme: "dark", lumoTheme: "html { --lumo-a: url(http://x/y); --lumo-b: 1px }\n[theme~=dark] { --lumo-a: red; color: blue }" })
    expect(settings).to.deep.equal({ theme: "dark", light: { "--lumo-a": "url(http://x/y)", "--lumo-b": "1px" }, dark: { "--lumo-a": "red" } })
  })

  it("accepts anything else without a change", () => {
    expect(getLibrary("vaadin").onSettingsChanged!({ theme: "light", lumoTheme: "nonsense" })).to.deep.equal({ theme: "light" })
    expect(getLibrary("vaadin").onSettingsChanged!({ theme: "light" })).to.deep.equal({ theme: "light" })
  })
})
