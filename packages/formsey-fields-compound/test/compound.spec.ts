import { expect } from "@open-wc/testing";
import { setLanguage } from "@formsey/core";
import "@formsey/fields-native";
import { accessible, createForm, find, query, record, type } from "../../formsey-fields-native/test/helpers";
import "../index";

describe("compound fields", () => {
  afterEach(() => setLanguage("en"))

  it("name consists of labelled fields with autocomplete", async () => {
    const form = await createForm([{ type: "name", name: "n", label: "Name", includePrefix: true }], { n: { givenName: "Ada" } })
    await accessible(form)
    expect(query(form, "n.givenName", "input").value).to.equal("Ada")
    expect(query(form, "n.prefix", "input").autocomplete).to.equal("honorific-prefix")
    const changes = record(form, "change")
    type(query(form, "n.familyName", "input"), "Lovelace")
    expect(changes[0].name).to.equal("n.familyName")
    expect(form.value).to.deep.equal({ n: { givenName: "Ada", familyName: "Lovelace" } })
  })

  it("address includes the selected parts and translates their labels", async () => {
    setLanguage("de")
    const form = await createForm([{ type: "address", name: "a", label: "Adresse", includeCity: true, includePostalCode: true, labelPostalCode: "PLZ!" }])
    await accessible(form)
    expect(find(form, "a").querySelectorAll("input").length).to.equal(2)
    expect(find(form, "a.postalCode").textContent).to.contain("PLZ!")
    expect(find(form, "a.city").textContent).not.to.contain("City").and.not.to.contain("formsey.")
  })
})
