import type { FieldDefinition, Form, FormDefinition } from "@formsey/core";
import { getLibrary } from "@formsey/core";
import "@formsey/fields-compound";
import "@formsey/fields-icon";
import "@formsey/fields-native";
import "@formsey/fields-native-extended";
import { expect, fixture, html } from "@open-wc/testing";
import { settled } from "../../formsey-fields-native/test/helpers";

/** Parts of other fields, which nobody uses in a definition. */
const INTERNAL = ["option", "repeatingSectionRenderer", "styledForm"]
/** Types that cannot be shown in an example: code only, or loaded from another server. */
const WITHOUT_EXAMPLE = ["template", "youtube", "iframe"]

const guide = await (await fetch(new URL("../../formsey-core/AI-GUIDE.md", import.meta.url))).text()
const examples = [...guide.matchAll(/```json\r?\n([\s\S]*?)```/g)].map(match => JSON.parse(match[1]) as { definition: FormDefinition, value: any })
const types = Object.keys(getLibrary("native").components).filter(type => !INTERNAL.includes(type))

/** All fields of a definition with those nested in them. */
function collect(definition: any): FieldDefinition[] {
  return [definition, ...["fields", "selections", "pages"].flatMap(key => (definition[key] || []).flatMap(collect)), ...["first", "second"].flatMap(key => definition[key] ? collect(definition[key]) : [])]
}

describe("guide for AI agents", () => {
  it("describes every field type in a table", () => {
    const described = guide.split(/\r?\n/).filter(line => line.startsWith("|")).flatMap(line => line.split("|")[1].match(/`[A-Za-z]+`/g) || []).map(type => type.slice(1, -1))
    expect(types.filter(type => !described.includes(type))).to.deep.equal([])
  })

  it("has an example for every field type and only uses types that exist", () => {
    const used = new Set(examples.flatMap(example => collect(example.definition)).flatMap(field => field.type || []))
    expect(types.filter(type => !used.has(type) && !WITHOUT_EXAMPLE.includes(type))).to.deep.equal([])
    expect([...used].filter(type => !types.includes(type))).to.deep.equal([])
  })

  it("knows the same field types as the list in the README", async () => {
    const readme = await (await fetch(new URL("../../../README.md", import.meta.url))).text()
    const list = readme.split("Field types of the native library:")[1].split("###")[0]
    // The README describes `icon` with its package
    expect(types.filter(type => type != "icon" && !list.includes("`" + type + "`"))).to.deep.equal([])
  })

  examples.forEach(({ definition, value }, i) => {
    it(`example ${i + 1} is rendered, valid and keeps its value`, async () => {
      const form = await fixture<Form>(html`<formsey-form .definition=${definition} .value=${value}></formsey-form>`)
      await settled(form)
      for (const field of definition.fields.filter(field => field.name)) {
        expect(form.findField(field.name!), field.name).to.exist
      }
      form.checkValidity()
      expect([...form.errors!].map(([path, error]) => `${path}: ${error.validityMessage}`)).to.deep.equal([])
      expect(form.value).to.deep.equal(value)
    })
  })
})
