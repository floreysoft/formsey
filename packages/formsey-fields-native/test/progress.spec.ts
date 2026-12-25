import { expect } from "@open-wc/testing";
import "../index";
import { accessible, createForm, find, settled } from "./helpers";

const bar = (form: any, name = "p") => find(form, name).querySelector("progress") as HTMLProgressElement
const text = (form: any, name = "p") => find(form, name).querySelector(".p span")?.textContent

describe("progress", () => {
  it("shows the value as percent", async () => {
    const form = await createForm([{ type: "progress", name: "p", label: "Copying" }], { p: 0.29 })
    expect(bar(form).position).to.equal(0.29)
    expect(text(form)).to.match(/^29\s?%$/)
    expect(bar(form).labels![0].textContent).to.equal("Copying")
    await accessible(form)
  })

  it("does not show 100% before it is done", async () => {
    const form = await createForm([{ type: "progress", name: "p", max: 1000 }], { p: 999 })
    expect(text(form)).to.match(/^99\s?%$/)
  })

  it("counts and follows the value", async () => {
    const form = await createForm([{ type: "progress", name: "p", label: "Files", max: 12, format: "count" }], { p: 3 })
    expect(text(form)).to.equal("3 of 12")
    expect(bar(form).position).to.equal(0.25)
    expect(bar(form).getAttribute("aria-valuetext")).to.equal("3 of 12")
    form.value = { p: 12 }
    await settled(form)
    expect(text(form)).to.equal("12 of 12")
    expect(bar(form).position).to.equal(1)
  })

  it("is undetermined without a usable value", async () => {
    const form = await createForm([{ type: "progress", name: "p", label: "Preparing" }, { type: "progress", name: "q", label: "Other" }], { q: "soon" })
    expect(bar(form).position).to.equal(-1)
    expect(text(form)).to.be.undefined
    expect(bar(form, "q").position).to.equal(-1)
    await accessible(form)
    form.value = { p: 0 }
    await settled(form)
    expect(bar(form).position).to.equal(0)
    form.value = {}
    await settled(form)
    expect(bar(form).position).to.equal(-1)
  })

  it("stays within the bar, and nothing to do is done", async () => {
    const form = await createForm([{ type: "progress", name: "a" }, { type: "progress", name: "b" }, { type: "progress", name: "c", max: 0, format: "none" }], { a: 7, b: -1, c: 0 })
    expect(["a", "b", "c"].map(name => bar(form, name).position)).to.deep.equal([1, 0, 1])
    expect(text(form, "c")).to.be.undefined
    await accessible(form)
  })

  it("has the color of its theme", async () => {
    const themes = [undefined, "default", "success", "warning", "danger", "other"]
    const form = await createForm(themes.map((theme, i) => ({ type: "progress", name: "p" + i, label: "Used", theme })), Object.fromEntries(themes.map((_, i) => ["p" + i, 0.5])))
    const color = (name: string) => getComputedStyle(find(form, name).querySelector(".p")!).getPropertyValue("--fs-bar-color")
    const colors = themes.map((_, i) => color("p" + i))
    expect([colors[0], colors[1], colors[5]], "the accent color").to.deep.equal(["", "", ""])
    expect(new Set(colors).size).to.equal(4)
    form.style.setProperty("--formsey-success-color", "#123456")
    expect(color("p2")).to.equal("#123456")
    await accessible(form)
  })
})
