import type { Form } from "@formsey/core";
import { expect } from "@open-wc/testing";
import "../index";
import "@formsey/fields-material";
import "@formsey/fields-vaadin";
import { createForm, OPTIONS } from "./helpers";

const COLUMNS = { xs: { formatter: "columns", columns: [1, 1] } }
const LONG = "A very long label that needs more than one line because it does not fit into the column, so it has to wrap"

/** The next frame has been painted. */
const painted = () => new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve)))

/** The distance between the middles of the inputs of the fields `a` and `b`. */
function distance(form: Form): number {
  const [a, b] = ["a", "b"].map(name => (form.findField(name) as any).alignmentElement.getBoundingClientRect() as DOMRect)
  return Math.abs(a.top + a.height / 2 - b.top - b.height / 2)
}

async function create(a: any, b: any, layout: any = COLUMNS): Promise<Form> {
  const form = await createForm([{ type: "form", name: "", layout, fields: [{ type: "string", name: "a", ...a }, { type: "string", name: "b", ...b }] } as any])
  await painted()
  return form
}

describe("alignment of the fields in a row", () => {
  const types: { [type: string]: any } = {
    string: {}, range: {}, duration: {}, timer: {}, checkbox: { controlLabel: "Yes" }, switch: { controlLabel: "Yes" }, checkboxes: { options: OPTIONS, layout: "vertical" },
    multipleChoice: { options: OPTIONS, layout: "vertical" }, select: { options: OPTIONS }, scale: {}, grid: { rows: OPTIONS, columns: OPTIONS }, toggle: { buttons: [{ name: "x", text: "X" }] }, button: { text: "Go" }
  }
  for (const [type, extra] of Object.entries(types)) {
    it(`${type}: with and without labels and help texts`, async () => {
      for (const [a, b] of [[{ label: "A" }, { label: "B" }], [{ label: "A" }, {}], [{}, { label: "B" }], [{ label: LONG }, { label: "B" }], [{ label: "A", helpText: "Help" }, { label: "B" }]]) {
        expect(distance(await create(a, { type, ...extra, ...b })), JSON.stringify([a, b])).to.be.below(1)
      }
    })
  }

  for (const library of ["native", "vaadin", "material"]) {
    it(`the descriptions of options do not count: ${library}`, async () => {
      const choices = (type: string, name: string, description?: string) => ({ type, name, label: name, layout: "vertical", options: [{ label: "One", value: "1", description }, { label: "Two", value: "2" }] })
      for (const type of ["multipleChoice", "checkboxes"]) {
        const form = await createForm([{ type: "form", name: "", layout: COLUMNS, fields: [choices(type, "a", "For a single person"), choices(type, "b")] }] as any, undefined, library)
        await painted()
        await painted()
        const [a, b] = ["a", "b"].map(name => {
          const control = form.findField(name)!.querySelector(".rb, .cm, vaadin-radio-button, vaadin-checkbox, md-radio, md-checkbox")!
          return (control.shadowRoot?.querySelector("[part=radio], [part=checkbox]") || control).getBoundingClientRect()
        })
        expect(Math.abs(a.top + a.height / 2 - b.top - b.height / 2), type).to.be.below(1.5)
      }
    })
  }

  it("the first line of a text area counts", async () => {
    const form = await create({ label: "A" }, { type: "text" })
    const [a, b] = ["a", "b"].map(name => (form.findField(name) as any).alignmentElement.getBoundingClientRect().top)
    expect(Math.abs(a - b)).to.be.below(1)
  })

  it("follows a change of the labels and the width", async () => {
    const form = await create({ label: "A label of some length" }, { label: "B" })
    form.style.cssText = "display:block;width:200px"
    await painted()
    await painted()
    expect(distance(form)).to.be.below(1)
  })

  for (const vertical of ["top", "middle", undefined]) {
    it(`works in a flex layout, vertical: ${vertical}`, async () => {
      expect(distance(await create({ label: "A" }, { type: "button", text: "Go" }, { xs: { formatter: "flex", direction: "horizontal", horizontal: "left", vertical } }))).to.be.below(1)
    })
  }

  it("does not move fields below each other", async () => {
    const form = await create({ label: "A" }, {}, { xs: { formatter: "columns", columns: [1] } })
    expect((form.findField("b") as HTMLElement).parentElement!.style.paddingTop).to.equal("")
  })
})
