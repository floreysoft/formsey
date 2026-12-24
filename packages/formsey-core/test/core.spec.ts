import { expect } from "@open-wc/testing";
import { clone, containsPath, getFormatter, getLibrary, getPath, joinPath, MESSAGES, migrateDefinition, registerMessages, relativePath, setLanguage, setPath, splitPath, translate } from "../index";

describe("areas layout", () => {
  it("gives fields that have not been placed a row of their own", () => {
    const fields = [{ type: "string", name: "a" }, { type: "string", name: "ab" }]
    const style = (i: number) => getFormatter("areas")!.fieldStyle!({ formatter: "areas", columns: [12], areas: ["ab ."] } as any, fields[i], fields, i)
    expect(style(0)).to.contain("grid-column:1/-1")
    expect(style(1)).to.contain("grid-area:_ab")
  })
})

describe("paths", () => {
  it("splits and joins paths", () => {
    expect(splitPath("guests[0].name")).to.deep.equal(["guests", "0", "name"])
    expect(joinPath("address", "city")).to.equal("address.city")
    expect(joinPath(undefined, "city")).to.equal("city")
    expect(joinPath("address", undefined)).to.equal("address")
  })

  it("only treats whole segments as parents", () => {
    expect(containsPath("a", "a.b")).to.be.true
    expect(containsPath("a", "a[0].b")).to.be.true
    expect(containsPath("a", "ab")).to.be.false
    expect(containsPath("", "a")).to.be.true
    expect(relativePath("a", "a.b")).to.equal("b")
  })

  it("creates missing objects and arrays", () => {
    const data = {}
    setPath(data, "guests[1].name", "Ada")
    expect(getPath(data, "guests[1].name")).to.equal("Ada")
    expect(Array.isArray(getPath(data, "guests"))).to.be.true
  })

  it("does not touch the prototype of objects", () => {
    try {
      setPath({}, "__proto__.polluted", true)
    } catch { }
    expect(({} as any).polluted).to.be.undefined
  })

  it("clones nested data", () => {
    const data = { a: [{ b: 1 }] }
    const copy = clone(data)
    copy.a[0].b = 2
    expect(data.a[0].b).to.equal(1)
  })
})

describe("translate()", () => {
  afterEach(() => {
    setLanguage("en")
    registerMessages("de", {})
  })

  it("falls back from the region to the language, English and the path", () => {
    setLanguage("de-AT")
    expect(translate("formsey.cancel")).to.equal("Abbrechen")
    setLanguage("pt-BR")
    expect(translate("formsey.cancel")).to.equal("Cancelar")
    setLanguage("fi")
    expect(translate("formsey.cancel")).to.equal("Cancel")
    expect(translate("formsey.unknown")).to.equal("formsey.unknown")
  })

  it("replaces placeholders and prefers messages of the application", () => {
    setLanguage("de")
    registerMessages("de", { formsey: { upload: { remove: "Weg mit {name}" } } })
    expect(translate("formsey.upload.remove", { name: "a.txt" })).to.equal("Weg mit a.txt")
    expect(translate("formsey.cancel")).to.equal("Abbrechen")
  })

  const texts = (messages: any, prefix = ""): [string, string][] => Object.entries<any>(messages).flatMap(([key, value]) => typeof value == "object" ? texts(value, prefix + key + ".") : [[prefix + key, value]])

  for (const language of ["de", "es", "fr", "pt"]) {
    it(`has all built-in messages in the language "${language}"`, () => {
      const english = texts(MESSAGES.en), translated = texts(MESSAGES[language])
      expect(translated.map(([key]) => key)).to.deep.equal(english.map(([key]) => key))
      const placeholders = (text: string) => (text.match(/\{\w+\}|\*/g) || []).sort()
      translated.forEach(([key, text], i) => {
        expect(text, key).to.match(/^\S(.*\S)?$/)
        expect(placeholders(text), key).to.deep.equal(placeholders(english[i][1]))
      })
    })
  }
})

describe("migrateDefinition()", () => {
  const old = {
    type: "form",
    layout: { grids: { xs: "grid-template-columns:minmax(0,1fr);grid-gap:10px 10px", m: "grid-template-columns:minmax(0,1fr) minmax(0,2fr);grid-gap:20px;padding:0px 0px" } },
    fields: [
      { type: "string", name: "a" },
      { type: "optionalSection", name: "b", form: { type: "form", fields: [{ type: "string", name: "c" }] } },
      { type: "selectableSection", name: "d", selections: [{ label: "X", value: "x", form: { fields: [{ type: "string", name: "e" }] } }] }
    ]
  }

  it("converts grids and nested forms without changing the original", () => {
    const before = JSON.stringify(old)
    const definition = migrateDefinition(old as any) as any
    expect(JSON.stringify(old)).to.equal(before)
    expect(definition.version).to.equal(1)
    expect(definition.layout.xs).to.deep.equal({ formatter: "columns", columns: [1], gaps: "narrow", padding: "none" })
    expect(definition.layout.m).to.deep.equal({ formatter: "columns", columns: [1, 2], gaps: "wide", padding: "none" })
    expect(definition.fields[1].fields[0].name).to.equal("c")
    expect(definition.fields[1].form).to.be.undefined
    expect(definition.fields[2].selections[0].fields[0].name).to.equal("e")
  })

  it("leaves current definitions alone", () => {
    const current = { type: "form", version: 1, fields: [] } as any
    expect(migrateDefinition(current)).to.equal(current)
  })
})

describe("libraries", () => {
  it("creates a library on demand and registers fields", () => {
    const library = getLibrary("test")
    library.registerField("x", "formsey-x", "x.js", { focusable: false })
    expect(getLibrary("test").components.x.focusable).to.be.false
    expect(library.components.x.template).to.be.a("function")
  })
})
