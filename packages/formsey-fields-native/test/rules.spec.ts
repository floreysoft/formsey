import { evaluateRule, Rule, setLanguage } from "@formsey/core";
import { aTimeout, expect } from "@open-wc/testing";
import "../index";
import { createForm, find, query, record, settled, type } from "./helpers";

const METHOD = { type: "select", name: "method", options: [{ label: "GET", value: "GET" }, { label: "POST", value: "POST" }, { label: "PUT", value: "PUT" }] }

/** Records the errors on the console, which are expected in some tests. */
function captureErrors(): { messages: string[], restore: () => void } {
  const original = console.error
  const messages: string[] = []
  console.error = (message: string) => messages.push(message)
  return { messages, restore: () => console.error = original }
}

describe("rules", () => {
  before(() => setLanguage("en"))

  describe("evaluateRule()", () => {
    const check = (value: any, conditions: Rule) => evaluateRule({ field: "a", ...conditions }, [{ fields: [{ type: "string", name: "a" }], value: { a: value } }])

    it("compares values", () => {
      expect(check("POST", { is: "POST" })).to.be.true
      expect(check("POST", { is: ["GET", "POST"] })).to.be.true
      expect(check("POST", { is: ["GET", "PUT"] })).to.be.false
      expect(check("POST", { isNot: "GET" })).to.be.true
      expect(check("POST", { isNot: ["GET", "POST"] })).to.be.false
      expect(check("5", { is: 5 }), "numbers stored as text").to.be.true
      expect(check(true, { is: true })).to.be.true
      expect(check(undefined, { is: false }), "a checkbox nobody has clicked").to.be.true
      expect(check(undefined, { is: "undefined" })).to.be.false
      expect(check(undefined, { isNot: "a" })).to.be.true
    })

    it("compares texts and selections", () => {
      expect(check("text/html", { contains: "/" })).to.be.true
      expect(check(["red", "green"], { contains: "red" })).to.be.true
      expect(check(["dark red"], { contains: "red" })).to.be.false
      expect(check("https://a.b", { startsWith: "https:" })).to.be.true
      expect(check("a.pdf", { endsWith: ".pdf" })).to.be.true
      expect(check(undefined, { startsWith: "a" })).to.be.false
    })

    it("compares numbers, dates and times", () => {
      expect(check("10", { above: 9 })).to.be.true
      expect(check(9, { above: 9 })).to.be.false
      expect(check(9, { atLeast: 9 })).to.be.true
      expect(check(-1, { below: 0 })).to.be.true
      expect(check(0, { atMost: 0 })).to.be.true
      expect(check("2026-12-24", { above: "2026-02-28" })).to.be.true
      expect(check("08:30", { below: "17:00" })).to.be.true
      expect(check(5, { atLeast: 1, atMost: 3 }), "all conditions have to be true").to.be.false
      expect(check(undefined, { below: 5 }), "nothing entered").to.be.false
    })

    it("knows whether something has been entered", () => {
      for (const value of [undefined, null, "", []]) {
        expect(check(value, { empty: true }), JSON.stringify(value)).to.be.true
      }
      expect(check(0, { empty: true })).to.be.false
      expect(check("a", { empty: false })).to.be.true
    })

    it("combines rules", () => {
      const scopes = [{ fields: [], value: { a: 1, b: 2 } }]
      const a = { field: "a", is: 1 }, b = { field: "b", is: 3 }
      expect(evaluateRule({ any: [a, b] }, scopes)).to.be.true
      expect(evaluateRule({ all: [a, b] }, scopes)).to.be.false
      expect(evaluateRule({ all: [a, { any: [b, { field: "b", above: 1 }] }] }, scopes)).to.be.true
      expect(evaluateRule({ any: [] }, scopes), "no rule at all").to.be.undefined
    })

    it("looks for fields from the inside to the outside", () => {
      const string = (name: string) => ({ type: "string", name })
      const outer = { fields: [string("a"), string("b"), { type: "form", name: "address", fields: [string("city")] }], value: { a: "outer", b: "outer", address: { city: "Hamburg" } } }
      const inner = { fields: [{ type: "panel", fields: [string("a")] }], value: {} }
      expect(evaluateRule({ field: "a", empty: true }, [inner, outer]), "an empty field hides the outer one").to.be.true
      expect(evaluateRule({ field: "b", is: "outer" }, [inner, outer])).to.be.true
      expect(evaluateRule({ field: "address.city", is: "Hamburg" }, [inner, outer])).to.be.true
    })

    it("reports a rule that makes no sense once and ignores it", () => {
      const { messages, restore } = captureErrors()
      const rule = { field: "a", equals: 1 } as Rule
      const results = [evaluateRule(rule, []), evaluateRule(rule, []), evaluateRule({ is: 1 }, []), evaluateRule({ field: "a" }, [])]
      restore()
      expect(results).to.deep.equal([undefined, undefined, undefined, undefined])
      expect(messages).to.have.length(3)
      expect(messages[0]).to.contain("equals")
    })
  })

  describe("visible", () => {
    const FIELDS = [METHOD, { type: "string", name: "body", visible: { field: "method", is: ["POST", "PUT"] } }, { type: "string", name: "last" }]

    it("shows a field depending on another one", async () => {
      const form = await createForm(FIELDS, { method: "GET" })
      expect(form.findField("body")).to.be.undefined
      const last = query(form, "last", "input")
      form.setValue("method", "POST")
      await settled(form)
      expect(form.findField("body")).to.exist
      expect(query(form, "last", "input"), "the other fields keep their elements").to.equal(last)
    })

    it("keeps the value of a hidden field out of the result and brings it back", async () => {
      const form = await createForm(FIELDS, { method: "POST", body: "text" })
      const changes = record(form, "change")
      const choose = async (method: string) => {
        find(form, "method").dispatchEvent(new CustomEvent("change", { detail: { name: "method", value: method } }))
        await settled(form)
      }
      await choose("GET")
      expect(form.value).to.deep.equal({ method: "GET" })
      expect(changes.at(-1).value, "the event has the same value").to.deep.equal({ method: "GET" })
      await choose("PUT")
      expect(form.value).to.deep.equal({ method: "PUT", body: "text" })
      expect(query(form, "body", "input").value).to.equal("text")
    })

    for (const [container, wrap] of [
      ["a section", (value: any) => value],
      ["the rows of a section", (value: any) => [value]],
      ["the rows of a table", (value: any) => ({ data: [value] })]] as [string, (value: any) => any][]) {
      it(`brings the value back within ${container}, also if input and change follow each other`, async () => {
        const fields = [{ type: "string", name: "method" }, { type: "string", name: "body", visible: { field: "method", is: "POST" } }]
        const value = wrap({ method: "POST", body: "text" })
        const type_ = Array.isArray(value) ? "repeatingSection" : value.data ? "table" : "form"
        const path = Array.isArray(value) ? "x[0].method" : value.data ? "x.data[0].method" : "x.method"
        const form = await createForm([{ type: type_, name: "x", fields } as any], { x: value })
        type(query(form, path, "input"), "GET")
        await settled(form)
        expect(JSON.stringify(form.value)).not.to.contain("text")
        type(query(form, path, "input"), "POST")
        await settled(form)
        expect(JSON.stringify(form.value)).to.contain("text")
      })
    }

    it("removes values the application has set, but remembers them", async () => {
      const form = await createForm(FIELDS, { method: "GET", body: "text" })
      expect(form.value).to.deep.equal({ method: "GET" })
      form.setValue("method", "POST")
      expect(form.value).to.deep.equal({ method: "POST", body: "text" })
      form.value = { method: "GET" }
      await settled(form)
      form.setValue("method", "POST")
      expect(form.value, "not those of the value before").to.deep.equal({ method: "POST" })
    })

    it("starts over with a reset", async () => {
      const form = await createForm(FIELDS, { method: "POST", body: "first" })
      type(query(form, "body", "input"), "second")
      form.setValue("method", "GET")
      form.reset()
      await settled(form)
      expect(form.value).to.deep.equal({ method: "POST", body: "first" })
    })

    it("does not validate hidden fields and forgets their errors", async () => {
      const form = await createForm([METHOD, { ...FIELDS[1], required: true }], { method: "POST" })
      expect(form.reportValidity()).to.be.false
      await aTimeout(10)
      expect([...form.errors!.keys()]).to.deep.equal(["body"])
      form.setValue("method", "GET")
      await settled(form)
      expect(form.errors!.size).to.equal(0)
      expect(form.reportValidity()).to.be.true
    })

    it("hides fields that depend on a hidden field", async () => {
      const form = await createForm([
        { type: "checkbox", name: "a" },
        { type: "checkbox", name: "b", visible: { field: "a", is: true } },
        { type: "string", name: "c", visible: { field: "b", is: true } }
      ], { a: true, b: true, c: "text" })
      expect(form.value).to.deep.equal({ a: true, b: true, c: "text" })
      form.setValue("a", false)
      expect(form.value).to.deep.equal({ a: false })
      form.setValue("a", true)
      expect(form.value).to.deep.equal({ a: true, b: true, c: "text" })
    })

    it("applies the default as soon as the field is shown", async () => {
      const form = await createForm([METHOD, { ...FIELDS[1], default: "standard" }], { method: "GET" })
      expect(form.value).to.deep.equal({ method: "GET" })
      form.setValue("method", "POST")
      await settled(form)
      expect(form.value).to.deep.equal({ method: "POST", body: "standard" })
    })

    for (const [place, wrap, path] of [
      ["", (fields: any[], value: any) => [fields, value], ""],
      [" of a section", (fields: any[], value: any) => [[{ type: "form", name: "x", fields }], { x: value }], "x."],
      [" of a section without a name", (fields: any[], value: any) => [[{ type: "form", fields }], value], ""],
      [" of a section within another one", (fields: any[], value: any) => [[{ type: "form", name: "x", fields: [{ type: "form", name: "y", fields }] }], { x: { y: value } }], "x.y."],
      [" of an entry", (fields: any[], value: any) => [[{ type: "repeatingSection", name: "x", fields }], { x: [value] }], "x[0]."],
      [" of a selection", (fields: any[], value: any) => [[{ type: "selectableSection", name: "x", selections: [{ label: "A", value: "a", fields }] }], { x: { selected: "a", ...value } }], "x."],
      [" of a row", (fields: any[], value: any) => [[{ type: "table", name: "x", fields }], { x: { data: [value] } }], "x.data[0]."]
    ] as [string, (fields: any[], value: any) => [any[], any], string][]) {
      it(`does not replace the values of a hidden section${place} by its defaults`, async () => {
        const visible = { field: "method", is: "POST" }
        const content = [{ type: "string", name: "city", default: "Berlin" }, { type: "form", name: "more", fields: [{ type: "string", name: "zip", default: "10115" }] }]
        const [fields, value] = wrap([{ type: "string", name: "method" }, { type: "form", name: "address", visible, fields: content }, { type: "string", name: "color", default: "red", visible }],
          { method: "POST", address: { city: "Hamburg", more: { zip: "21109" } }, color: "blue" })
        const form = await createForm(fields, value)
        const before = form.value, changes = record(form, "change")
        type(query(form, path + "method", "input"), "GET")
        await settled(form)
        expect(changes, "only the change of the user").to.have.length(1)
        expect(JSON.stringify(form.value)).not.to.match(/Berlin|Hamburg|red|blue/)
        type(query(form, path + "method", "input"), "POST")
        await settled(form)
        expect(form.value).to.deep.equal(before)
        expect(query(form, path + "address.city", "input").value).to.equal("Hamburg")
      })
    }

    it("does not replace hidden values by defaults if one rule depends on another", async () => {
      const form = await createForm([{
        type: "form", name: "x", fields: [
          { type: "form", name: "y", fields: [{ type: "string", name: "method" }, { type: "string", name: "color", default: "red", visible: { field: "other", is: "1" } }] },
          { type: "string", name: "other", visible: { field: "y.method", is: "POST" } }]
      }], { x: { y: { method: "POST", color: "blue" }, other: "1" } })
      const before = form.value
      type(query(form, "x.y.method", "input"), "GET")
      await settled(form)
      expect(form.value).to.deep.equal({ x: { y: { method: "GET" } } })
      type(query(form, "x.y.method", "input"), "POST")
      await settled(form)
      expect(form.value).to.deep.equal(before)
    })

    it("takes over what the application sets for a hidden field", async () => {
      const form = await createForm(FIELDS, { method: "POST", body: "text" })
      type(query(form, "body", "input"), "changed")
      form.setValue("method", "GET")
      form.setValue("body", "new")
      form.setValue("method", "POST")
      expect(form.value).to.deep.equal({ method: "POST", body: "new" })
    })

    it("hides sections, with and without a name", async () => {
      const visible = { field: "on", is: true }
      const form = await createForm([
        { type: "checkbox", name: "on" },
        { type: "form", name: "address", visible, fields: [{ type: "string", name: "city" }] },
        { type: "panel", visible, fields: [{ type: "string", name: "x" }, { type: "selectableSection", selections: [{ value: "a", label: "A", fields: [{ type: "string", name: "fromA" }] }, { value: "b", label: "B", fields: [{ type: "string", name: "fromB" }] }] }] }
      ], { on: true, address: { city: "Hamburg" }, x: "1", selection: "b", fromB: "2" })
      const before = form.value
      form.setValue("on", false)
      await settled(form)
      expect(form.value).to.deep.equal({ on: false })
      expect(form.findField("x")).to.be.undefined
      form.setValue("on", true)
      await settled(form)
      expect(form.value).to.deep.equal(before)
    })

    it("uses the values of the same row", async () => {
      const rows = { fields: [{ type: "string", name: "kind" }, { type: "string", name: "size", visible: { field: "kind", is: "box" } }, { type: "string", name: "note", visible: { field: "notes", is: true } }] }
      const value = [{ kind: "box", size: "1", note: "n" }, { kind: "bag", size: "2", note: "n" }]
      const expected = [{ kind: "box", size: "1" }, { kind: "bag" }]
      const form = await createForm([
        { type: "checkbox", name: "notes" },
        { type: "repeatingSection", name: "section", ...rows },
        { type: "table", name: "table", ...rows }
      ], { section: value, table: { data: value } })
      expect(form.value.section).to.deep.equal(expected)
      expect(form.value.table.data).to.deep.equal(expected)
      expect(form.findField("section[0].size")).to.exist
      expect(form.findField("section[1].size")).to.be.undefined
      expect(form.findField("table.data[0].size")).to.exist
      expect(form.findField("table.data[1].size")).to.be.undefined
      form.setValue("notes", true)
      await settled(form)
      expect(form.value.section, "a field outside of the row").to.deep.equal([{ kind: "box", size: "1", note: "n" }, { kind: "bag", note: "n" }])
      expect(form.findField("table.data[1].note")).to.exist
    })

    it("does not give a remembered value to another row", async () => {
      const form = await createForm([{ type: "repeatingSection", name: "rows", fields: [{ type: "string", name: "kind" }, { type: "string", name: "size", visible: { field: "kind", is: "box" } }] }],
        { rows: [{ kind: "bag", size: "hidden" }, { kind: "bag" }] })
      find<any>(form, "rows").move(0, 1)
      await settled(form)
      form.setValue("rows[0].kind", "box")
      expect(form.value.rows).to.deep.equal([{ kind: "box" }, { kind: "bag" }])
    })

    it("allows several fields with the same name", async () => {
      const form = await createForm([METHOD,
        { type: "string", name: "value", visible: { field: "method", is: "GET" } },
        { type: "text", name: "value", visible: { field: "method", isNot: "GET" } }
      ], { method: "GET", value: "text" })
      expect(find(form, "value").definition.type).to.equal("string")
      form.setValue("method", "POST")
      await settled(form)
      expect(find(form, "value").definition.type).to.equal("text")
      expect(form.value).to.deep.equal({ method: "POST", value: "text" })
    })

    it("hides only one of two fields that exclude each other", async () => {
      const form = await createForm([{ type: "string", name: "a", visible: { field: "b", empty: true } }, { type: "string", name: "b", visible: { field: "a", empty: true } }], { a: "1", b: "2" })
      expect(form.value).to.deep.equal({ b: "2" })
      expect(form.findField("b")).to.exist
      expect(form.findField("a")).to.be.undefined
    })

    it("survives rules that depend on themselves", async () => {
      const { messages, restore } = captureErrors()
      const form = await createForm([
        { type: "string", name: "a", default: "x", visible: { field: "a", empty: true } },
        { type: "string", name: "b", default: "y", visible: { field: "c", empty: true } },
        { type: "string", name: "c", default: "z", visible: { field: "b", empty: true } }
      ])
      const changes = record(form, "change")
      await aTimeout(50)
      restore()
      expect(changes).to.have.length(0)
      expect(messages.filter(message => message.includes("over and over"))).to.have.length(1)
    })

    it("does not leave a gap in a layout with areas", async () => {
      const form = await createForm([{
        type: "form", name: "f", fields: [METHOD, { type: "string", name: "body", visible: { field: "method", is: "POST" } }, { type: "string", name: "last" }],
        layout: { xs: { formatter: "areas", columns: [1, 1], areas: ["method method", "body body", "last ."] } }
      }], { f: { method: "GET" } })
      const areas = () => getComputedStyle(find(form, "f").querySelector(".ffg")!).gridTemplateAreas
      expect(areas()).to.equal(`"_method _method" "_last ."`)
      form.setValue("f.method", "POST")
      await settled(form)
      expect(areas()).to.equal(`"_method _method" "_body _body" "_last ."`)
    })
  })

  describe("required, disabled and readonly", () => {
    it("can depend on other fields", async () => {
      const form = await createForm([METHOD, { type: "string", name: "a", label: "A", required: { field: "method", is: "POST" }, readonly: { field: "method", is: "PUT" } }, { type: "string", name: "b", disabled: { field: "a", empty: true } }], { method: "GET" })
      const a = query(form, "a", "input"), b = query(form, "b", "input")
      expect([a.required, a.readOnly, b.disabled]).to.deep.equal([false, false, true])
      form.setValue("method", "POST")
      type(a, "text")
      await settled(form)
      expect([a.required, a.readOnly, b.disabled]).to.deep.equal([true, false, false])
      form.setValue("method", "PUT")
      await settled(form)
      expect([a.required, a.readOnly]).to.deep.equal([false, true])
    })

    for (const field of [{ type: "string" }, { type: "select", options: METHOD.options }, { type: "multipleChoice", options: METHOD.options }, { type: "checkboxes", options: METHOD.options }]) {
      it(`removes the error of a ${field.type} that is not required anymore`, async () => {
        const form = await createForm([{ type: "checkbox", name: "on" }, { ...field, name: "a", required: { field: "on", is: true } }], { on: true })
        expect(form.reportValidity()).to.be.false
        await settled(form)
        expect(find(form, "a").querySelector(".lfet")).to.exist
        form.setValue("on", false)
        await settled(form)
        expect(find(form, "a").querySelector(".lfet")).not.to.exist
        expect(form.errors!.size).to.equal(0)
      })
    }

    it("only changes the definition of a field if the result changes", async () => {
      const form = await createForm([{ type: "string", name: "a" }, { type: "string", name: "b", required: { field: "a", empty: false } }], { a: "1" })
      const definition = find(form, "b").definition
      form.setValue("a", "12")
      await settled(form)
      expect(find(form, "b").definition).to.equal(definition)
    })
  })

  describe("options", () => {
    const OPERATOR = { type: "select", name: "operator", options: [{ label: "is", value: "is" }, { label: "is above", value: "above", visible: { field: "kind", is: "number" } }, { label: "contains", value: "contains", visible: { field: "kind", is: "text" } }] }

    it("are offered depending on another field", async () => {
      const form = await createForm([{ type: "string", name: "kind" }, OPERATOR, { ...OPERATOR, type: "list", name: "list" }], { kind: "number", operator: "above", list: "above" })
      const values = (name: string) => find(form, name).definition.options.map((option: any) => option.value)
      expect(values("operator")).to.deep.equal(["is", "above"])
      form.setValue("kind", "text")
      expect(form.value, "an option that cannot be chosen anymore").to.deep.equal({ kind: "text" })
      await settled(form)
      expect(values("operator")).to.deep.equal(["is", "contains"])
      expect(values("list")).to.deep.equal(["is", "contains"])
    })

    it("are removed from a selection of several", async () => {
      const form = await createForm([{ type: "string", name: "kind" }, { ...OPERATOR, type: "checkboxes" }], { kind: "number", operator: ["is", "above"] })
      form.setValue("kind", "text")
      await settled(form)
      expect(form.value).to.deep.equal({ kind: "text", operator: ["is"] })
    })

    it("are not used as default while they are hidden", async () => {
      const form = await createForm([{ type: "string", name: "kind" }, { ...OPERATOR, default: "above" }], { kind: "text" })
      const changes = record(form, "change")
      await aTimeout(30)
      expect(changes).to.have.length(0)
      expect(form.value).to.deep.equal({ kind: "text" })
    })
  })

  it("count in the navigator", async () => {
    const navigator = document.createElement("formsey-form-navigator") as any
    navigator.definition = { type: "form", fields: [METHOD, { type: "string", name: "a", visible: { field: "method", is: "POST" } }, { type: "string", name: "b", required: { field: "method", is: "GET" } }] }
    navigator.value = { method: "GET" }
    document.body.append(navigator)
    await navigator.updateComplete
    expect(navigator.shadowRoot.querySelectorAll(".dot")).to.have.length(2)
    expect(navigator.shadowRoot.querySelectorAll(".required")).to.have.length(1)
    navigator.remove()
  })
})
