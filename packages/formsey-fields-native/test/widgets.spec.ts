import { expect } from "@open-wc/testing";
import "../index";
import type { UploadField } from "../index";
import { accessible, createForm, find, OPTIONS, press, query, record, settled, type } from "./helpers";

describe("choices", () => {
  it("checkboxes keep the order of the options", async () => {
    const form = await createForm([{ type: "checkboxes", name: "c", options: OPTIONS }], { c: ["blue"] })
    const boxes = find(form, "c").querySelectorAll<HTMLInputElement>("input[type=checkbox]")
    boxes[0].click()
    expect(form.value.c).to.deep.equal(["red", "blue"])
    await settled(form)
    boxes[2].click()
    expect(form.value.c).to.deep.equal(["red"])
  })

  it("checkboxes accept another text", async () => {
    const form = await createForm([{ type: "checkboxes", name: "c", options: OPTIONS, other: true }], { c: ["red"] })
    const text = query(form, "c", ".other input:not([type=checkbox])")
    expect(text.disabled).to.be.true
    query(form, "c", ".other input[type=checkbox]").click()
    await settled(form)
    expect(text.disabled).to.be.false
    type(text, "Purple")
    expect(form.value.c).to.deep.equal(["red", "Purple"])
    await settled(form)
    query(form, "c", ".other input[type=checkbox]").click()
    expect(form.value.c).to.deep.equal(["red"])
  })

  it("multiple choice shows and accepts another text", async () => {
    const form = await createForm([{ type: "multipleChoice", name: "c", options: OPTIONS, other: true }], { c: "Purple" })
    const radios = find(form, "c").querySelectorAll<HTMLInputElement>("input[type=radio]")
    const text = query(form, "c", ".other input:not([type=radio])")
    expect(radios[3].checked).to.be.true
    expect(text.value).to.equal("Purple")
    radios[1].click()
    expect(form.value.c).to.equal("green")
    await settled(form)
    expect(text.value).to.equal("")
    radios[3].click()
    await settled(form)
    type(text, "Pink")
    expect(form.value.c).to.equal("Pink")
  })

  it("select opens with the keyboard and takes the focus back", async () => {
    const form = await createForm([{ type: "select", name: "s", label: "S", options: OPTIONS }], { s: "green" })
    const trigger = query(form, "s", "button.trigger")
    expect(trigger.textContent).to.contain("Green")
    trigger.focus()
    press(trigger, "ArrowDown")
    await settled(form)
    await accessible(form)
    const active = () => (form.querySelector("formsey-styled-form")!.shadowRoot!.activeElement as HTMLElement)
    expect(active().textContent).to.contain("Green")
    press(active(), "ArrowDown")
    expect(active().textContent).to.contain("Blue")
    active().click()
    await settled(form)
    expect(form.value.s).to.equal("blue")
    expect(find(form, "s").querySelector(".popup")).to.be.null
    expect(active()).to.equal(trigger)
  })

  it("select closes with Escape without a change", async () => {
    const form = await createForm([{ type: "select", name: "s", label: "S", options: OPTIONS }], { s: "green" })
    query(form, "s", "button.trigger").click()
    await settled(form)
    press(find(form, "s").querySelector(".popup")!, "Escape")
    await settled(form)
    expect(find(form, "s").querySelector(".popup")).to.be.null
    expect(form.value.s).to.equal("green")
  })

  it("combobox shows the label of its value and can be used with the keyboard", async () => {
    const form = await createForm([{ type: "combobox", name: "c", label: "C", options: OPTIONS }], { c: "green" })
    const input = query(form, "c", "input")
    expect(input.value).to.equal("Green")
    input.focus()
    press(input, "ArrowDown")
    await settled(form)
    await accessible(form)
    press(input, "ArrowDown")
    await settled(form)
    expect(press(input, "Enter").defaultPrevented).to.be.true
    await settled(form)
    expect(form.value.c).to.equal("blue")
    expect(input.value).to.equal("Blue")
    type(input, "Something else")
    expect(form.value.c).to.equal("Something else")
  })

  it("list selects several values", async () => {
    const form = await createForm([{ type: "list", name: "l", label: "L", options: OPTIONS, multiselect: true }], { l: ["red"] })
    find(form, "l").querySelectorAll<HTMLElement>("formsey-option button, formsey-option")[0].click()
    find(form, "l").querySelectorAll<HTMLElement>("formsey-option>button")[2]?.click()
    expect(form.value.l).to.be.an("array")
    await accessible(form)
  })

  it("images select one or several values", async () => {
    const images = [{ src: "data:,", label: "One" }, { src: "data:,", value: "2", label: "Two" }]
    const form = await createForm([{ type: "images", name: "one", images }, { type: "images", name: "many", images, multiple: true }])
    const click = (path: string, i: number) => find(form, path).querySelectorAll<HTMLInputElement>("input")[i].click()
    click("one", 0)
    click("one", 1)
    expect(form.value.one).to.equal("2")
    click("many", 1)
    click("many", 0)
    expect(form.value.many).to.deep.equal(["One", "2"])
  })
})

describe("upload", () => {
  const file = (name: string, size = 3, type = "text/plain") => new File(["x".repeat(size)], name, { type })

  it("adds and removes files", async () => {
    const form = await createForm([{ type: "upload", name: "u", label: "U", multiple: true }])
    await find<UploadField>(form, "u").addFiles([file("a.txt"), file("b.txt")])
    await settled(form)
    expect(form.value.u.map((f: any) => f.name)).to.deep.equal(["a.txt", "b.txt"])
    expect(form.value.u[0].data).to.match(/^data:text\/plain/)
    await accessible(form)
    query(form, "u", "button").click()
    expect(form.value.u.map((f: any) => f.name)).to.deep.equal(["b.txt"])
  })

  it("refuses wrong types, large files and too many files", async () => {
    const form = await createForm([{ type: "upload", name: "u", multiple: true, accept: [".txt", "image/*"], maxSize: 5, maxFiles: 2 }])
    await find<UploadField>(form, "u").addFiles([file("a.exe", 1, "application/x-msdownload"), file("big.txt", 10), file("1.txt"), file("2.png", 1, "image/png"), file("3.txt")])
    await settled(form)
    expect(form.value.u.map((f: any) => f.name)).to.deep.equal(["1.txt", "2.png"])
    const text = find(form, "u").textContent
    expect(text).to.contain("a.exe").and.to.contain("big.txt")
    expect(form.checkValidity(), "refused files do not block the form").to.be.true
  })
})

describe("buttons", () => {
  const fields = [
    { type: "string", name: "s", label: "S", required: true },
    { type: "button", name: "send", text: "Send", buttonType: "submit" },
    { type: "button", name: "again", text: "Again", buttonType: "reset" },
    { type: "button", name: "other", icon: "Plus", tooltip: "Add" }
  ]

  it("submit only sends valid forms and passes the value", async () => {
    const form = await createForm(fields)
    const submits = record(form, "submit")
    query(form, "send", "button").click()
    await settled(form)
    expect(submits).to.deep.equal([])
    expect(find(form, "s").contains((form.querySelector("formsey-styled-form")!.shadowRoot!.activeElement)), "focus on the error").to.be.true
    type(query(form, "s", "input"), "x")
    query(form, "send", "button").click()
    expect(submits).to.deep.equal([{ value: { s: "x" } }])
  })

  it("reset restores the value set by the application", async () => {
    const form = await createForm(fields, { s: "first" })
    type(query(form, "s", "input"), "second")
    await settled(form)
    query(form, "again", "button").click()
    await settled(form)
    expect(form.value).to.deep.equal({ s: "first" })
    expect(query(form, "s", "input").value).to.equal("first")
  })

  it("reports clicks with the path and names buttons without a text", async () => {
    const form = await createForm(fields)
    const clicks = record(form, "click")
    query(form, "other", "button").click()
    expect(clicks[0].name).to.equal("other")
    await accessible(form)
  })

  it("asks for confirmation", async () => {
    const form = await createForm([{ type: "button", name: "del", text: "Delete", confirm: true }])
    const clicks = record(form, "click").filter
    const names: string[] = []
    form.addEventListener("click", e => (<any>e).detail?.name && names.push((<any>e).detail.name))
    query(form, "del", "button").click()
    await settled(form)
    expect(names).to.deep.equal([])
    const popup = query(form, "del", ".popup")
    popup.querySelector<HTMLElement>("button")!.click()
    await settled(form)
    expect(names).to.deep.equal(["del"])
  })
})

describe("theme", () => {
  it("shows the outlines of all controls without any settings", async () => {
    const form = await createForm([{ type: "string", name: "s", label: "S" }, { type: "checkbox", name: "c", label: "C" }, { type: "button", name: "b", text: "B" }])
    // The border has a transition
    await new Promise(resolve => setTimeout(resolve, 200))
    for (const [path, selector] of [["s", "input"], ["c", ".cm"], ["b", "button"]]) {
      const { borderTopColor, borderTopWidth } = getComputedStyle(query(form, path, selector))
      expect(borderTopWidth, path).to.equal("1px")
      expect(borderTopColor, path).to.not.equal("rgba(0, 0, 0, 0)")
    }
  })
})
