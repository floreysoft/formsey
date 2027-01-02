import { getMessages, registerMessages, setLanguage } from "@formsey/core";
import { expect } from "@open-wc/testing";
import { sendKeys } from "@web/test-runner-commands";
import "../index";
import type { UploadField } from "../index";
import { accessible, createForm, find, finishAnimations, OPTIONS, press, query, record, settled, type, waitUntil } from "./helpers";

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
    type(text, "Purple")
    expect(form.value.c).to.deep.equal(["red", "Purple"])
    await settled(form)
    expect(query(form, "c", ".other input[type=checkbox]").checked, "selected by typing").to.be.true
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
    type(text, "Pink")
    expect(form.value.c).to.equal("Pink")
    await settled(form)
    expect(radios[3].checked, "selected by typing").to.be.true
    for (const kind of ["multipleChoice", "checkboxes"]) {
      const locked = await createForm([{ type: kind, name: "c", options: OPTIONS, other: true, readonly: true }])
      expect(query(locked, "c", ".other input:not(.hid)").disabled, kind).to.be.true
    }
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

  it("select and list find options by their first letters", async () => {
    const options = ["Alpha", "Beta", "Brno", "Big Ben", "Gamma"].map(label => ({ label, value: label }))
    const form = await createForm([{ type: "select", name: "s", label: "S", options }, { type: "list", name: "l", label: "L", options }], { s: "Alpha" })
    const trigger = query(form, "s", "button.trigger")
    const typed = async (key: string) => {
      const event = press(trigger, key)
      await settled(form)
      return [form.value.s, event.defaultPrevented]
    }
    // The same letter goes on to the next one
    for (const expected of ["Beta", "Brno", "Big Ben", "Beta"]) expect(await typed("b")).to.deep.equal([expected, true])
    expect(await typed("Tab")).to.deep.equal(["Beta", false])
    await new Promise(resolve => setTimeout(resolve, 1050))
    expect(await typed(" "), "opens the list").to.deep.equal(["Beta", false])
    // Without a pause, which would start another text
    for (const key of ["b", "i", "g", " ", "b"]) press(trigger, key)
    await settled(form)
    expect(form.value.s).to.equal("Big Ben")
    expect(await typed("x"), "there is none").to.deep.equal(["Big Ben", true])
    expect(find(form, "s").querySelector(".popup")).to.be.null

    const active = () => (form.querySelector("formsey-styled-form")!.shadowRoot!.activeElement as HTMLElement)
    form.focusField("l")
    press(active(), "g")
    expect(active().textContent).to.contain("Gamma")
    expect(form.value.l, "only the focus moves").to.be.undefined
  })

  it("a popup closes when its field is scrolled out of view", async () => {
    const form = await createForm([{ type: "select", name: "s", options: OPTIONS }])
    const area = document.createElement("div")
    area.style.cssText = "height:200px;overflow:auto"
    form.replaceWith(area)
    area.append(form)
    form.style.cssText = "display:block;height:1000px"
    await settled(form)
    query(form, "s", "button.trigger").click()
    await settled(form)
    const popup = () => find(form, "s").querySelector(".popup")
    const scroll = async (top: number) => {
      area.scrollTop = top
      area.dispatchEvent(new Event("scroll"))
      await settled(form)
    }
    await scroll(5)
    expect(popup()).to.exist
    await scroll(300)
    expect(popup()).to.be.null
  })

  it("a popup stays open when something else is scrolled", async () => {
    const form = await createForm([{ type: "select", name: "s", options: OPTIONS }])
    const other = document.createElement("div")
    other.style.cssText = "position:fixed;top:400px;height:50px;overflow:auto"
    form.after(other)
    query(form, "s", "button.trigger").click()
    await settled(form)
    other.dispatchEvent(new Event("scroll"))
    await settled(form)
    expect(find(form, "s").querySelector(".popup")).to.exist
    other.remove()
  })

  it("a popup closes when its column of a table is scrolled out of view", async () => {
    const form = await createForm([{ type: "table", name: "t", fields: ["a", "b", "c", "d", "e"].map(name => ({ type: "select", name, label: name, options: OPTIONS })) }], { t: { data: [{}] } })
    form.style.cssText = "display:block;width:300px"
    await settled(form)
    query(form, "t.data[0].a", "button.trigger").click()
    await settled(form)
    const popup = () => find(form, "t.data[0].a").querySelector(".popup")
    expect(popup()).to.exist
    const area = query(form, "t", ".results")
    area.scrollLeft = area.scrollWidth
    await waitUntil(() => !popup(), "closed")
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
  it("keeps text and icons as far from the border as the text of other fields", async () => {
    const form = await createForm([{ type: "string", name: "s" }, { type: "upload", name: "u", multiple: true }], { u: [{ name: "a.txt", type: "text/plain", size: 1, data: "data:text/plain,a" }] })
    const distance = getComputedStyle(query(form, "s", "input")).paddingLeft
    const box = query(form, "u", ".input").getBoundingClientRect()
    for (const [row, first, last] of [[".prompt", "span", "svg"], [".files", "svg", "button"]]) {
      expect(getComputedStyle(query(form, "u", row)).paddingRight, row).to.equal(distance)
      const left = query(form, "u", row + ">" + first).getBoundingClientRect().left - box.left
      const right = box.right - query(form, "u", row + ">" + last).getBoundingClientRect().right
      expect(left, row).to.be.closeTo(parseFloat(distance) + 1, 1)
      expect(right, row).to.be.closeTo(parseFloat(distance) + 1, 1)
    }
  })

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

  it("keeps the other values when a file is chosen", async () => {
    const form = await createForm([{ type: "string", name: "s" }, { type: "upload", name: "u" }], { s: "Ada" })
    const inputs = record(form, "input")
    const input = query(form, "u", "input"), files = new DataTransfer()
    files.items.add(file("a.txt"))
    input.files = files.files
    // Browsers send both
    input.dispatchEvent(new Event("input", { bubbles: true, composed: true }))
    expect(form.value).to.deep.equal({ s: "Ada" })
    expect(inputs).to.deep.equal([])
    input.dispatchEvent(new Event("change", { bubbles: true }))
    await waitUntil(() => form.value.u)
    expect(form.value.s).to.equal("Ada")
    expect(form.value.u[0].name).to.equal("a.txt")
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

describe("links", () => {
  const names = (form: HTMLElement) => {
    const names: string[] = []
    form.addEventListener("click", e => (<any>e).detail?.name && names.push((<any>e).detail.name))
    return names
  }

  it("fire a click event and are only as wide as their text", async () => {
    const form = await createForm([{ type: "link", name: "more", text: "More settings" }, { type: "string", name: "a", label: "A" }])
    form.style.cssText = "display:block;width:600px"
    const clicks = names(form), link = query(form, "more", "button")
    link.click()
    expect(clicks).to.deep.equal(["more"])
    expect(link.offsetWidth).to.be.below(200)
    expect(link.getBoundingClientRect().left).to.be.closeTo(find(form, "more").getBoundingClientRect().left, 1)
    const { backgroundColor, borderTopWidth, paddingLeft, color } = getComputedStyle(link)
    expect([backgroundColor, borderTopWidth, paddingLeft, color]).to.deep.equal(["rgba(0, 0, 0, 0)", "0px", "4px", "rgb(29, 78, 216)"])
    expect(getComputedStyle(link.querySelector("span")!).textDecorationLine).to.equal("underline")
    await accessible(form)
  })

  it("can be at the right, disabled and have a look of their own", async () => {
    const form = await createForm([{ type: "link", name: "right", text: "Right", align: "right" }, { type: "link", name: "center", text: "Center", align: "center" }, { type: "link", name: "off", text: "Off", disabled: true }], {}, "native",
      { fonts: { "--formsey-link-font": "12px monospace", "--formsey-link-decoration": "none" }, colors: { light: { "--formsey-link-color": "rgb(1, 2, 3)" } } } as any)
    form.style.cssText = "display:block;width:600px"
    const right = query(form, "right", "button"), box = find(form, "right").getBoundingClientRect(), center = query(form, "center", "button").getBoundingClientRect()
    expect(right.getBoundingClientRect().right).to.be.closeTo(box.right, 1)
    expect(center.left - box.left).to.be.closeTo(box.right - center.right, 1)
    const { fontSize, fontFamily, textDecorationLine, color } = getComputedStyle(right.querySelector("span")!)
    expect({ fontSize, fontFamily, textDecorationLine, color }).to.deep.equal({ fontSize: "12px", fontFamily: "monospace", textDecorationLine: "none", color: "rgb(1, 2, 3)" })
    const clicks = names(form)
    query(form, "off", "button").click()
    expect(clicks).to.deep.equal([])
  })

  it("break long texts on narrow screens", async () => {
    const form = await createForm([{ type: "link", name: "a", text: "A long text that needs more than a single line on a phone" }])
    form.style.cssText = "display:block;width:200px"
    await settled(form)
    expect(find(form, "a").scrollWidth).to.be.at.most(200)
    expect(query(form, "a", "button").offsetHeight).to.be.above(30)
  })

  it("keep their look when they focus, ask or open something", async () => {
    const form = await createForm([
      { type: "link", name: "del", text: "Delete", confirm: true }, { type: "link", name: "clear", text: "Clear", confirm: "click" },
      { type: "popupSection", name: "p", trigger: { type: "link", text: "Open" }, fields: [{ type: "string", name: "a" }] }
    ])
    const clicks = names(form)
    const press = async (name: string, selector: string) => {
      const link = query(form, name, selector)
      link.focus()
      expect(getComputedStyle(link).borderTopWidth, name).to.equal("0px")
      link.click()
      await settled(form)
    }
    await press("clear", "button")
    finishAnimations(form)
    expect(getComputedStyle(query(form, "clear", "button")).color).to.equal("rgb(185, 28, 28)")
    await press("del", "formsey-link button")
    expect(clicks).to.deep.equal([])
    query(form, "del", ".popup button").click()
    await settled(form)
    expect(clicks).to.deep.equal(["del"])
    query(form, "p", "formsey-link button").click()
    await settled(form)
    expect(query(form, "p", ".popup")).to.exist
  })

  it("show the whole outline when they have the focus", async () => {
    const fields = [{ type: "link", name: "a", text: "Settings" }, { type: "link", name: "b", text: "A long text that needs more than a single line", align: "right" }, { type: "string", name: "c" }]
    for (const layout of [undefined, { xs: { formatter: "flex", direction: "horizontal", horizontal: "left" } }]) {
      const form = await createForm([{ type: "form", fields, layout }])
      form.style.cssText = "display:block;width:200px"
      await settled(form)
      for (const name of ["a", "b"]) {
        const link = query(form, name, "button")
        await sendKeys({ press: "Tab" })
        link.focus()
        expect(link.matches(":focus-visible"), name).to.be.true
        const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(link), width = parseFloat(outlineWidth), outside = width + parseFloat(outlineOffset)
        expect([outlineStyle, width]).to.deep.equal(["solid", 2])
        const box = link.getBoundingClientRect(), wrapper = link.closest(".lfw")!, room = wrapper.getBoundingClientRect()
        expect(getComputedStyle(wrapper).overflowX, "cuts off what is outside").to.equal("hidden")
        expect(Math.min(box.left - room.left, box.top - room.top, room.right - box.right, room.bottom - box.bottom), name).to.be.at.least(outside - 0.1)
        const text = link.querySelector("span")!.getBoundingClientRect()
        expect(text.left - box.left + outside, "the outline does not lie on the text").to.be.at.least(width)
      }
    }
  })

  it("do not move the others when they ask for a second click", async () => {
    for (const layout of [undefined, { xs: { formatter: "flex", direction: "horizontal", horizontal: "left" } }]) {
      const form = await createForm([{ type: "form", layout, fields: [{ type: "link", name: "clear", text: "Clear", confirm: "click" }, { type: "button", name: "next", text: "Next" }] }])
      const place = () => { const { x, y } = query(form, "next", "button").getBoundingClientRect(); return [x, y] }
      const [x, y] = place()
      query(form, "clear", "button").click()
      await settled(form)
      // The width of the link is rounded
      expect(place()[0]).to.be.closeTo(x, 1)
      expect(place()[1]).to.be.closeTo(y, 1)
      const hint = query(form, "clear", ".hint")
      expect(hint.textContent, "for screen readers").to.not.equal("")
      expect([hint.offsetWidth, hint.offsetHeight]).to.deep.equal([1, 1])
    }
  })

  it("can be read in dark forms", async () => {
    const form = await createForm([
      { type: "link", name: "a", text: "Link" }, { type: "link", name: "d", text: "Danger", theme: "danger" }, { type: "link", name: "w", text: "Warning", theme: "warning" },
      { type: "link", name: "c", text: "Clear", confirm: "click", theme: "warning" }
    ], {}, "native", { mode: "dark", colors: { dark: { "--formsey-accent-color": "#d97706", "--formsey-color": "#e5e7eb", "--formsey-background": "#1f2226" } } } as any)
    const color = (name: string) => getComputedStyle(query(form, name, "button")).color
    const warning = color("c")
    expect(warning).to.equal(color("w"))
    query(form, "c", "button").click()
    await settled(form)
    finishAnimations(form)
    expect(color("c"), "asks for the second click").to.equal(color("d"))
    expect(color("c")).to.not.equal(warning)
    await accessible(form)
  })

  it("need no type if the element is used directly", async () => {
    for (const type of ["button", "link"]) {
      const element = document.createElement("formsey-" + type) as any
      element.definition = { text: "Delete", name: "x", confirm: true }
      document.body.append(element)
      try {
        await waitUntil(() => element.querySelector("button"), type)
        expect(element.querySelector("button").textContent).to.contain("Delete")
        expect(element.querySelector("button").closest("formsey-button,formsey-link").localName).to.equal("formsey-" + type)
      } finally {
        element.remove()
      }
    }
  })
})

describe("theme", () => {
  describe("header of tables", () => {
    it("keeps the words of its names together if the table is edited, also without rows", async () => {
      const edited = (width?: any) => ({
        type: "table", name: "t", edit: true, fields: [{ type: "string", name: "a", label: "Item" }, { type: "checkbox", name: "b", label: "Finished" }, { type: "checkbox", name: "c", label: "Confirmed" }],
        layout: { xs: { formatter: "table", columns: [{ field: "a", visible: true }, { field: "b", visible: true, horizontal: "center", width }, { field: "c", visible: true, sortable: true, searchable: true }] } }
      })
      const form = await createForm([edited({ selection: "minmax" })])
      form.style.cssText = "display:block;width:120px;overflow-wrap:break-word"
      await settled(form)
      const names = () => [...find(form, "t").querySelectorAll<HTMLElement>("[role=columnheader] span")]
      expect(names().map(({ textContent }) => textContent)).to.deep.equal(["Item", "Finished", "Confirmed"])
      for (const name of names()) {
        expect(name.offsetHeight, name.textContent!).to.be.below(30)
        expect(name.offsetWidth, name.textContent!).to.be.at.least(name.scrollWidth)
      }
      form.definition = { type: "form", fields: [edited({ selection: "minmax", value: { minWidth: 40, minWidthUnit: "px", maxWidth: 40, maxWidthUnit: "px" } })] } as any
      await settled(form)
      expect(names()[1].offsetWidth, "with a width of its own it is cut").to.be.at.most(40)
    })

    const definition = {
      type: "table", name: "t", mode: "readonly", selectable: true, multiselect: true, key: "id", search: true, height: "80px", fields: [{ type: "string", name: "a", label: "A" }, { type: "string", name: "b", label: "B" }],
      layout: { xs: { formatter: "table", fixedColumns: 1, columns: [{ field: "a", visible: true, sortable: true }, { field: "b", visible: true }] } }
    }
    const create = (theme?: any) => createForm([definition], { t: { data: [{ id: 1, a: "x", b: "y" }, { id: 2, a: "x", b: "y" }], selections: [1] } }, "native", theme)
    const size = (form: any, selector: string) => parseFloat(getComputedStyle(query(form, "t", selector)).fontSize)
    const SORTABLE = ".head .fs-sort>span", PLAIN = ".head .cell>span"

    it("the number of selected rows, the boxes and the icons keep their size", async () => {
      const parts = [".count", ".head .mark", ".head .fs-search", ".head .fs-sort fs-icon"]
      const sizes = (form: any) => parts.map(selector => [size(form, selector), query(form, "t", selector).offsetWidth, query(form, "t", selector).offsetHeight])
      const form = await create(), before = sizes(form)
      expect(size(form, ".count")).to.be.closeTo(size(form, SORTABLE) * 0.65, 0.1)
      expect(sizes(await create({ fonts: { "--formsey-table-header-font": "bold 30px monospace" } }))).to.deep.equal(before)
    })

    it("the number of selected rows is neither cut off nor over the name of the first column", async () => {
      const data = Array.from({ length: 120 }, (_, id) => ({ id, a: "x", b: "y" }))
      for (const selections of [[1], data.map(({ id }) => id)]) {
        const form = await createForm([definition], { t: { data, selections } }, "native", { fonts: { "--formsey-table-cell-padding": "4px 8px" } })
        const box = (selector: string) => query(form, "t", selector).getBoundingClientRect(), count = box(".count")
        expect(query(form, "t", ".count").textContent).to.equal(String(selections.length))
        expect(count.top, "with its border").to.be.at.least(box(".head").top + 1)
        expect(count.right).to.be.at.most(box(SORTABLE).left)
      }
    })

    it("a relative font size is the same in all columns", async () => {
      const normal = size(await create(), PLAIN), form = await create({ fonts: { "--formsey-table-header-font": "600 .9em sans-serif" } })
      expect(size(form, PLAIN)).to.be.closeTo(normal * 0.9, 0.05)
      expect(size(form, SORTABLE)).to.be.closeTo(normal * 0.9, 0.05)
    })

    it("has the font of the form if that is set", async () => {
      const form = await create({ fonts: { "--formsey-font": "400 17px monospace" } })
      for (const selector of [SORTABLE, PLAIN]) {
        const { fontSize, fontWeight, fontFamily } = getComputedStyle(query(form, "t", selector))
        expect([fontSize, fontWeight, fontFamily], selector).to.deep.equal(["17px", "400", "monospace"])
      }
    })

    it("always covers the rows below it", async () => {
      for (const background of ["none", "rgba(255, 0, 0, 0.2)", undefined]) {
        const form = await create({ colors: { light: { "--formsey-background": "rgb(250, 251, 252)", "--formsey-table-header-background": background } } })
        for (const selector of [".head", ".head .fixed"]) {
          const element = query(form, "t", selector), above = getComputedStyle(element, "::before")
          expect(getComputedStyle(element).backgroundColor, selector).to.equal("rgb(250, 251, 252)")
          expect(above.backgroundColor, selector).to.equal(background?.startsWith("rgba") ? background : "rgba(0, 0, 0, 0)")
          expect(above.backgroundImage == "none", selector).to.equal(!!background)
          // Also below its line
          expect(parseFloat(above.height) + parseFloat(above.borderBottomWidth), selector).to.be.closeTo(element.getBoundingClientRect().height, 0.1)
        }
      }
    })
  })

  it("tables without a border show an error as well", async () => {
    for (const border of [undefined, "none", "0", "3px solid green"]) {
      const form = await createForm([{ type: "table", name: "t", label: "T", required: true, addRows: true, fields: [{ type: "string", name: "a", label: "A" }] }], {}, "native", { spacing: { "--formsey-table-border": border } })
      const results = query(form, "t", ".results"), size = () => [results.offsetHeight, results.clientHeight, getComputedStyle(results).borderTopWidth], before = size()
      form.reportValidity()
      await settled(form)
      const { outlineWidth, outlineStyle, outlineColor, outlineOffset, borderTopColor } = getComputedStyle(results)
      expect([outlineWidth, outlineStyle, outlineColor, outlineOffset, borderTopColor], border).to.deep.equal(["1px", "solid", "rgb(185, 28, 28)", "-1px", "rgb(185, 28, 28)"])
      expect(size(), "nothing moves").to.deep.equal(before)
    }
  })

  it("the button to remove a row is never cut off at the right", async () => {
    const fields = ["a", "b", "c"].map(name => ({ type: "string", name, label: name }))
    for (const width of ["800px", "220px"]) {
      const form = await createForm([{ type: "table", name: "t", mode: "edit", addRows: true, fields }], { t: { data: [{ a: "x" }] } }, "native", { spacing: { "--formsey-table-cell-padding": "0" } } as any)
      Object.assign(form.style, { display: "block", width })
      await waitUntil(() => form.getBoundingClientRect().width <= parseInt(width))
      const box = query(form, "t", ".results"), button = query(form, "t", ".fs-remove").getBoundingClientRect(), { left } = box.getBoundingClientRect()
      expect(box.scrollWidth > box.clientWidth, "scrolled").to.equal(width == "220px")
      // It grows by this while the mouse is over it
      expect(button.right + button.width * .06, width).to.be.at.most(left + box.clientLeft + box.clientWidth)
    }
  })

  it("tables can be without lines and with an own header", async () => {
    const definition = { type: "table", name: "t", mode: "edit", fields: [{ type: "string", name: "a", label: "A" }] }
    const read = async (theme?: any) => {
      const form = await createForm([definition], { t: { data: [{ a: "x" }, { a: "y" }] } }, "native", theme), box = query(form, "t", ".results"), head = query(form, "t", ".head")
      const text = [...head.querySelectorAll<HTMLElement>("*")].find(e => !e.children.length && e.textContent!.trim() == "A")!
      return { border: getComputedStyle(box).borderTopWidth, line: getComputedStyle(head).borderBottomWidth, font: getComputedStyle(text).font }
    }
    const before = await read(), after = await read({ fonts: { "--formsey-table-header-font": "bold 13px monospace", "--formsey-table-border": "none", "--formsey-table-line": "none" } })
    expect([before.border, before.line]).to.deep.equal(["1px", "1px"])
    expect([after.border, after.line]).to.deep.equal(["0px", "0px"])
    expect(after.font).to.contain("13px").and.to.contain("monospace")
    expect(before.font).to.not.contain("monospace")
  })

  it("the text between entries is in the middle", async () => {
    const form = await createForm([{ type: "repeatingSection", name: "r", separator: "and", sortable: false, fields: [{ type: "string", name: "a" }] }], { r: [{ a: "1" }, { a: "2" }] })
    const separator = query(form, "r", ".fs-separator").getBoundingClientRect(), [above, below] = ["r[0].a", "r[1].a"].map(path => query(form, path, "input").getBoundingClientRect())
    expect(below.top - separator.bottom).to.be.closeTo(separator.top - above.bottom, 1)
    const remove = [...find(form, "r").querySelectorAll<HTMLElement>(".fs-remove")][1].getBoundingClientRect()
    expect((remove.top + remove.bottom) / 2, "button next to the field").to.be.closeTo((below.top + below.bottom) / 2, 2)
  })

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

  it("texts show several lines, also if the height of inputs is set", async () => {
    const form = await createForm([{ type: "text", name: "a" }], {}, "native", { fonts: { "--formsey-font": "16px/20px monospace" }, spacing: { "--formsey-input-height": "30px" } } as any)
    expect(query(form, "a", "textarea").clientHeight).to.be.at.least(60)
  })

  it("shows long texts completely on narrow screens", async () => {
    const long = "A long text that needs more than a single line on a phone"
    const form = await createForm([
      { type: "checkbox", name: "c", controlLabel: long }, { type: "switch", name: "s", controlLabel: long }, { type: "string", name: "r", label: long, required: true },
      { type: "list", name: "l", options: [long].map(label => ({ label, value: "1" })) }, { type: "grid", name: "g", rows: [{ label: long, value: "r" }], columns: OPTIONS },
      { type: "string", name: "after" }
    ], {}, "native", { fonts: { "--formsey-font": "16px/20px monospace" }, spacing: { "--formsey-input-height": "30px" } } as any)
    form.style.cssText = "display:block;width:300px"
    await settled(form)
    const fields = ["c", "s", "r", "l", "g", "after"].map(path => find(form, path).getBoundingClientRect())
    for (const [path, selector] of [["c", ".cfl"], ["s", ".swl"], ["l", ".label"], ["g", ".grt"]]) {
      const element = query(form, path, selector)
      expect(element.offsetHeight, path).to.be.at.least(40)
      expect(element.scrollWidth, path).to.be.at.most(300)
    }
    fields.slice(1).forEach((field, i) => expect(field.top, "nothing overlaps").to.be.at.least(fields[i].bottom))
    // The marker is not next to the label, but behind its last word
    const text = document.createRange()
    text.selectNodeContents(query(form, "r", ".lfl"))
    const marker = query(form, "r", ".lfr").getBoundingClientRect()
    expect(marker.bottom).to.be.closeTo(query(form, "r", ".lfl").getBoundingClientRect().bottom, 12)
    expect(marker.top).to.be.above([...text.getClientRects()][0].bottom - 1)
  })

  it("inputs of a table have a minimum width", async () => {
    const field = (name: string, type: string) => ({ type, name, label: name })
    const form = await createForm([{ type: "table", name: "t", fields: [field("a", "string"), field("b", "number"), field("c", "select"), field("d", "number"), field("e", "string")] }], { t: { data: [{}] } }, "native", { fonts: { "--formsey-font": "16px monospace" } } as any)
    form.style.cssText = "display:block;width:300px"
    await settled(form)
    const widths = [...find(form, "t").querySelectorAll<HTMLElement>(".editing .row .cell.auto")].map(cell => cell.offsetWidth)
    expect(widths.length).to.equal(5)
    ;[128, 80, 128, 80, 128].forEach((width, i) => expect(widths[i]).to.be.at.least(width))
    expect(query(form, "t", ".results").scrollWidth).to.be.above(300)
  })

  it("checkboxes and radio buttons can have a border of their own", async () => {
    const form = await createForm([{ type: "checkbox", name: "a" }, { type: "multipleChoice", name: "b", options: OPTIONS }, { type: "string", name: "c" }], {}, "native", { colors: { light: { "--formsey-border": "rgb(1, 1, 1)", "--formsey-checkbox-border": "rgb(2, 2, 2)" } } } as any)
    const colors = [["a", ".cm"], ["b", ".rb"], ["c", ".input"]].map(([path, selector]) => getComputedStyle(query(form, path, selector)).borderTopColor)
    expect(colors).to.deep.equal(["rgb(2, 2, 2)", "rgb(2, 2, 2)", "rgb(1, 1, 1)"])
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
    finishAnimations(form)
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
    finishAnimations(form)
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
    const boxes = [...query(form, "c", ".choices").children].slice(0, 3).map(element => element.getBoundingClientRect())
    expect([boxes[1].top - boxes[0].bottom, boxes[2].top - boxes[1].bottom].map(Math.round), "a wide gap, then narrow ones").to.deep.equal([16, 8])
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

  it("are still there if there is an error", async () => {
    const form = await createForm([{ type: "string", name: "a", label: "A", required: true, helpText: "Two letters" }])
    form.reportValidity()
    await settled(form)
    const input = query(form, "a", "input")
    const texts = input.getAttribute("aria-describedby")!.split(" ").map(id => query(form, "a", "#" + id).textContent!.trim())
    expect(texts).to.deep.equal([input.validationMessage, "Two letters"])
    await accessible(form)
  })

  it("errors have the registered text instead of the one of the browser", async () => {
    const before = getMessages("en")
    setLanguage("en")
    registerMessages("en", { formsey: { validity: { rangeOverflow: "Too much" } } })
    try {
      const form = await createForm([{ type: "number", name: "a", max: 3 }, { type: "number", name: "b", min: 3 }], { a: 5, b: 1 })
      form.reportValidity()
      await settled(form)
      expect(query(form, "a", ".lfet").textContent!.trim()).to.equal("Too much")
      expect(query(form, "b", ".lfet").textContent!.trim()).to.equal(query(form, "b", "input").validationMessage)
    } finally {
      registerMessages("en", before || {})
    }
  })

  it("change with the definition", async () => {
    const field = (helpText: string) => ({ type: "string", name: "a", label: "A", helpText, helpTextFormat: "html" })
    const form = await createForm([field("<b>one</b>")])
    form.definition = { type: "form", fields: [field("<i>two</i>")] } as any
    await settled(form)
    expect(find(form, "a").querySelector(".lfht")!.textContent!.trim()).to.equal("two")
  })
})
