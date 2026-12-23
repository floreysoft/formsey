import { expect, waitUntil } from "@open-wc/testing";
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

  describe("to a server", () => {
    const uploadUrl = "/test-uploads?path=file1&public=true"
    const upload = (more = {}) => createForm([{ type: "upload", name: "u", label: "U", multiple: true, uploadUrl, ...more }])

    it("sends each file on its own and keeps the key instead of the content", async () => {
      const form = await upload()
      await find<UploadField>(form, "u").addFiles([file("a.txt"), file("Übung, 1;2.txt", 4)])
      await settled(form)
      expect(form.value.u).to.deep.equal([
        { name: "a.txt", type: "text/plain", size: 3, key: "POST|file1|true|1|file|a.txt" },
        { name: "Übung, 1;2.txt", type: "text/plain", size: 4, key: "POST|file1|true|1|file|Übung, 1;2.txt" }
      ])
      expect(form.checkValidity()).to.be.true
      await accessible(form)
      query(form, "u", "button").click()
      expect(form.value.u.map((f: any) => f.name)).to.deep.equal(["Übung, 1;2.txt"])
    })

    it("shows previews of uploaded images, but none for images of an earlier visit", async () => {
      const form = await upload()
      await find<UploadField>(form, "u").addFiles([file("a.png", 1, "image/png")])
      await settled(form)
      expect(query<HTMLImageElement>(form, "u", "img").src).to.match(/^blob:/)
      const later = await createForm([{ type: "upload", name: "u", uploadUrl }], { u: form.value.u })
      expect(find(later, "u").querySelector("img")).to.be.null
      expect(find(later, "u").textContent).to.contain("a.png")
    })

    it("is invalid until all files have arrived", async () => {
      const form = await upload({ required: true })
      const done = find<UploadField>(form, "u").addFiles([file("slow.txt")])
      await settled(form)
      expect(query<HTMLElement>(form, "u", "progress")).to.exist
      await accessible(form)
      expect(form.reportValidity()).to.be.false
      await settled(form)
      expect(find(form, "u").textContent).to.contain("Please wait")
      await done
      await settled(form)
      expect(find(form, "u").textContent).not.to.contain("Please wait")
      expect(form.checkValidity()).to.be.true
    })

    it("cancels uploads", async () => {
      const form = await upload()
      const done = find<UploadField>(form, "u").addFiles([file("slow.txt"), file("b.txt")])
      await settled(form)
      expect(form.reportValidity()).to.be.false
      await settled(form)
      query(form, "u", "button").click()
      await done
      await settled(form)
      expect(form.value.u.map((f: any) => f.name)).to.deep.equal(["b.txt"])
      expect(find(form, "u").querySelector("progress, .lfet")).to.be.null
    })

    it("reports failed uploads together with refused files", async () => {
      const form = await upload({ accept: [".txt"] })
      await find<UploadField>(form, "u").addFiles([file("a.exe", 1, ""), file("fail.txt"), file("login.txt"), file("b.txt")])
      await settled(form)
      expect(form.value.u.map((f: any) => f.name)).to.deep.equal(["b.txt"])
      const text = find(form, "u").textContent
      expect(text).to.contain("a.exe").and.to.contain("fail.txt").and.to.contain("login.txt")
      expect(form.checkValidity(), "failed uploads do not block the form").to.be.true
    })

    it("counts files on their way and offers no second file for single uploads", async () => {
      const form = await upload({ multiple: false })
      const field = find<UploadField>(form, "u")
      const done = field.addFiles([file("slow.txt")])
      await settled(form)
      expect(field.querySelector("input[type=file]")).to.be.null
      await field.addFiles([file("b.txt")])
      await done
      expect(form.value.u.map((f: any) => f.name)).to.deep.equal(["slow.txt"])
    })

    it("drops uploads if the form gets another value or is removed", async () => {
      const form = await upload()
      const field = find<UploadField>(form, "u")
      const done = field.addFiles([file("slow.txt")])
      await settled(form)
      form.value = { u: [{ name: "other.txt", type: "", size: 1, key: "k" }] }
      await done
      await settled(form)
      expect(form.value.u.map((f: any) => f.name)).to.deep.equal(["other.txt"])
      const removed = field.addFiles([file("slow.txt")])
      await settled(form)
      form.remove()
      await removed
      expect(form.value.u).to.have.length(1)
    })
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
  it("has the same font and background in all inputs", async () => {
    const form = await createForm([{ type: "string", name: "a" }, { type: "text", name: "b" }, { type: "select", name: "c", options: ["x"] }], {}, "native",
      { fonts: { "--formsey-input-font": "17px monospace" }, colors: { light: { "--formsey-shade": "rgb(1, 2, 3)" } } } as any)
    const root = form.querySelector("formsey-styled-form")!.shadowRoot!
    expect(getComputedStyle(root.querySelector("formsey-select .text")!).fontSize).to.equal("17px")
    for (const selector of ["formsey-string input", "formsey-text textarea", "formsey-select .trigger"]) {
      const { fontSize, fontFamily, backgroundColor } = getComputedStyle(root.querySelector(selector)!)
      expect({ fontSize, fontFamily, backgroundColor }, selector).to.deep.equal({ fontSize: "17px", fontFamily: "monospace", backgroundColor: "rgb(1, 2, 3)" })
    }
  })

  it("can change the space, the focus, the marker and the help text of fields", async () => {
    const form = await createForm([{ type: "string", name: "a", label: "A", required: true, helpText: "Help" }, { type: "checkbox", name: "b" }, { type: "select", name: "c", options: ["x"] }], { b: true }, "native", {
      colors: { light: { "--formsey-border-focus": "rgb(1, 2, 3)", "--formsey-focus-shadow": "rgb(4, 5, 6) 0px 0px 2px 0px", "--formsey-label-color-focus": "rgb(7, 8, 9)", "--formsey-label-opacity": "0.5", "--formsey-help-text-opacity": "0.4" } },
      fonts: { "--formsey-help-font": "19px monospace", "--formsey-required-marker": '"*"' },
      spacing: { "--formsey-label-padding": "1px 2px 3px 4px", "--formsey-input-padding": "5px", "--formsey-checkbox-size": "10px", "--formsey-help-text-order": "-1" }
    } as any)
    const style = (path: string, selector: string, pseudo?: string) => getComputedStyle(query(form, path, selector), pseudo)
    expect(style("a", ".lfl").padding).to.equal("1px 2px 3px 4px")
    expect(style("a", ".lfl").opacity).to.equal("0.5")
    expect(style("a", ".lfr", "::before").content).to.equal('"*"')
    expect(style("a", ".input").padding).to.equal("5px")
    expect(style("c", ".trigger").padding).to.equal("5px")
    expect(style("b", ".cm").width).to.equal("10px")
    const [box, mark] = [".cm", ".cm svg"].map(selector => query(form, "b", selector).getBoundingClientRect())
    expect(mark.width).to.be.lessThan(box.width)
    expect(mark.x + mark.width / 2, "checkmark in the middle").to.be.closeTo(box.x + box.width / 2, 0.1)
    expect(mark.y + mark.height / 2, "checkmark in the middle").to.be.closeTo(box.y + box.height / 2, 0.1)
    expect(style("a", ".lfht").opacity).to.equal("0.4")
    expect(style("a", ".lfht>div").fontSize).to.equal("19px")
    const [label, help, input] = [".lfl", ".lfht", ".input"].map(selector => query(form, "a", selector).getBoundingClientRect())
    expect(help.top).to.be.at.least(label.bottom)
    expect(input.top).to.be.at.least(help.bottom)
    for (const [path, selector] of [["a", ".input"], ["c", ".trigger"]]) {
      const parts = [query(form, path, selector), query(form, "a", ".lfl")]
      // Transitions do not run in a tab in the background
      parts.forEach(part => part.style.transition = "none")
      parts[0].focus()
      expect(style(path, selector).borderTopColor).to.equal("rgb(1, 2, 3)")
      expect(style(path, selector).boxShadow).to.equal("rgb(4, 5, 6) 0px 0px 2px 0px")
      if (path == "a") expect(style("a", ".lfl").color).to.equal("rgb(7, 8, 9)")
    }
  })

  it("opens the pickers of the browser in the mode of the form", async () => {
    const types = ["date", "time", "datetime", "month", "week"]
    for (const mode of ["light", "dark"]) {
      const form = await createForm(types.map(type => ({ type, name: type }) as any), {}, "native", { mode } as any)
      for (const type of types) {
        expect(getComputedStyle(query(form, type, "input")).colorScheme, type).to.equal(mode)
      }
    }
  })

  it("shows an error at the control and does not move anything", async () => {
    const fields = ["string", "select", "checkbox", "multipleChoice", "checkboxes", "color", "list", "toggle"]
    const form = await createForm(fields.map(type => ({ type, name: type, label: type, required: true, options: ["x", "y"], buttons: [{ value: "x", text: "X" }, { value: "y", text: "Y" }] }) as any), {}, "native", { colors: { light: { "--formsey-error-text-color": "rgb(1, 2, 3)" } } } as any)
    const controls = [".input", ".trigger", ".cm", ".rb", ".cm", ".input", ".options", "button"].map((selector, i) => query(form, fields[i], selector))
    const place = (control: Element) => { const { x, width, height } = control.getBoundingClientRect(); return { x, width, height } }
    const before = controls.map(place)
    form.reportValidity()
    await form.updateComplete
    await new Promise(resolve => setTimeout(resolve, 300))
    expect(controls.map(place)).to.deep.equal(before)
    expect(controls[0].matches(":focus"), "the first error has the focus").to.be.true
    expect(getComputedStyle(controls[0]).boxShadow).to.contain("rgb(1, 2, 3)")
    controls.forEach((control, i) => {
      expect(getComputedStyle(control).borderTopColor, fields[i]).to.equal("rgb(1, 2, 3)")
      expect(getComputedStyle(query(form, fields[i], ".lfl")).color, fields[i]).to.equal("rgb(1, 2, 3)")
      expect(getComputedStyle(query(form, fields[i], ".lfw")).backgroundColor, fields[i]).to.equal("rgba(0, 0, 0, 0)")
    })
  })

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

describe("range", () => {
  it("has the same outline as a text field", async () => {
    const form = await createForm([{ type: "string", name: "a", label: "A" }, { type: "range", name: "b", label: "B", min: 0, max: 10 }])
    const box = (name: string) => {
      const input = query(form, name, "input"), { left, width, height, top } = input.getBoundingClientRect()
      return [left, width, height, top - find(form, name).getBoundingClientRect().top, getComputedStyle(input).borderTopWidth]
    }
    expect(box("b")).to.deep.equal(box("a"))
  })
})

describe("color", () => {
  it("has the dot in the middle of the input, however high it is", async () => {
    const form = await createForm([{ type: "color", name: "a", label: "A" }, { type: "color", name: "b", label: "B" }], { a: "#ff0000" })
    for (const height of ["2em", "50px"]) {
      form.style.setProperty("--formsey-input-height", height)
      for (const name of ["a", "b"]) {
        const middle = (selector: string) => {
          const { top, height } = find(form, name).querySelector(selector)!.getBoundingClientRect()
          return top + height / 2
        }
        const input = middle(".cf>input")
        expect(middle(".cfp"), name + height).to.be.closeTo(input, 0.6)
        expect(middle(".cfp>input"), name + height).to.be.closeTo(input, 0.6)
      }
    }
  })
})

describe("all options at once", () => {
  it("checkboxes select and deselect all, but keep another text", async () => {
    const form = await createForm([{ type: "checkboxes", name: "c", label: "C", options: OPTIONS, selectAll: true, other: true }], { c: ["green", "Purple"] })
    const all = () => query(form, "c", "input[type=checkbox]")
    await accessible(form)
    expect([all().indeterminate, all().checked]).to.deep.equal([true, false])
    expect(getComputedStyle(all().parentElement!.querySelector(".cm")!, "::after").width, "a line instead of the checkmark").not.to.equal("auto")
    all().click()
    await settled(form)
    expect(form.value.c).to.deep.equal(["red", "green", "blue", "Purple"])
    expect([all().indeterminate, all().checked]).to.deep.equal([false, true])
    all().click()
    await settled(form)
    expect(form.value.c).to.deep.equal(["Purple"])
  })

  it("a list selects the options that have been found", async () => {
    const form = await createForm([{ type: "list", name: "l", label: "L", options: OPTIONS, multiselect: true, selectAll: true, searchThreshold: 1 }], { l: ["red"] })
    await accessible(form)
    type(query(form, "l", ".search input"), "e")
    await settled(form)
    type(query(form, "l", ".search input"), "blu")
    await settled(form)
    expect(find(form, "l").querySelector(".all"), "a single option").to.be.null
    type(query(form, "l", ".search input"), "")
    await settled(form)
    const all = () => query(form, "l", ".all input")
    expect(all().indeterminate).to.be.true
    all().click()
    await settled(form)
    expect(form.value.l).to.have.members(["red", "green", "blue"])
    all().click()
    await settled(form)
    expect(form.value.l).to.deep.equal([])
  })
})

describe("groups of options", () => {
  const GROUPED = [{ label: "None", value: "0" }, { label: "Berlin", value: "b", group: "Germany" }, { label: "Bonn", value: "o", group: "Germany" }, { label: "Paris", value: "p", group: "France" }]

  it("have headings, and the arrow keys move across them", async () => {
    const form = await createForm([{ type: "list", name: "l", label: "L", options: GROUPED }], { l: "o" })
    await accessible(form)
    expect([...find(form, "l").querySelectorAll(".oh")].map(heading => heading.textContent)).to.deep.equal(["Germany", "France"])
    const options = [...find(form, "l").querySelectorAll<HTMLElement>("button")]
    options[2].focus()
    press(options[2], "ArrowDown")
    const active = form.querySelector("formsey-styled-form")!.shadowRoot!.activeElement as HTMLElement
    expect(active.textContent).to.contain("Paris")
    active.click()
    expect(form.value.l).to.equal("p")
  })

  it("are shown by select and combobox", async () => {
    const form = await createForm([{ type: "select", name: "s", label: "S", options: GROUPED }, { type: "combobox", name: "c", label: "C", options: GROUPED }])
    query(form, "s", "button.trigger").click()
    await settled(form)
    expect(find(form, "s").querySelectorAll(".popup .oh").length).to.equal(2)
    press(find(form, "s").querySelector(".popup")!, "Escape")
    await settled(form)
    type(query(form, "c", "input"), "B")
    await settled(form)
    await accessible(form)
    expect([...find(form, "c").querySelectorAll(".popup .oh")].map(heading => heading.textContent)).to.deep.equal(["Germany"])
    press(query(form, "c", "input"), "ArrowDown")
    await settled(form)
    press(query(form, "c", "input"), "Enter")
    await settled(form)
    expect(form.value.c).to.equal("o")
  })
})

describe("help texts", () => {
  const HTML = "See <a href='https://example.com/a' onclick='alert(1)' style='color:red'>our <b>terms</b></a><script>window.hacked = true</script><img src=x onerror='window.hacked = true'><a href=' java\nscript:alert(1)'>no</a><custom-tag>text</custom-tag><svg><a href='javascript:alert(1)'>svg</a></svg>"

  it("stay text by default", async () => {
    const form = await createForm([{ type: "string", name: "a", label: "A", helpText: HTML }])
    expect(find(form, "a").querySelector(".lfht")!.textContent).to.equal(HTML)
  })

  it("show links and formatting, but nothing that runs", async () => {
    const form = await createForm([{ type: "string", name: "a", label: "A", helpText: HTML, helpTextFormat: "html" }, { type: "title", label: "T", helpText: "<i>x</i>", helpTextFormat: "html" }])
    await accessible(form)
    const help = find(form, "a").querySelector(".lfht>div")!
    expect(help.innerHTML.replace(/<!--.*?-->/g, "")).to.equal("See <a href=\"https://example.com/a\" target=\"_blank\" rel=\"noopener noreferrer\">our <b>terms</b></a><a>no</a>text")
    expect((<any>window).hacked).to.be.undefined
    expect(form.querySelector("formsey-styled-form")!.shadowRoot!.querySelector("formsey-title i")!.textContent).to.equal("x")
  })

  it("change with the definition", async () => {
    const field = (helpText: string) => ({ type: "string", name: "a", label: "A", helpText, helpTextFormat: "html" })
    const form = await createForm([field("<b>one</b>")])
    form.definition = { type: "form", fields: [field("<i>two</i>")] } as any
    await settled(form)
    expect(find(form, "a").querySelector(".lfht")!.textContent!.trim()).to.equal("two")
  })
})
