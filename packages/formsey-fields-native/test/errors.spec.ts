import type { Form, Settings } from "@formsey/core";
import { InvalidError, InvalidErrors } from "@formsey/core";
import { expect } from "@open-wc/testing";
import { emulateMedia } from "@web/test-runner-commands";
import "../index";
import { accessible, createForm, find, finishAnimations, query, settled, waitUntil } from "./helpers";

const LONG = "Please tell us in a few words what you would like to do, so that the right person can answer your question"
const OPTIONS = [{ label: "Red", value: "red" }, { label: "Green", value: "green" }]
const LINE = { spacing: { "--formsey-error-layout": "line" } }

const string = (name: string, more = {}) => ({ type: "string", name, label: name, required: true, ...more })
const columns = (count: number, more = {}) => ({ xs: { formatter: "columns", columns: Array(count).fill(1), gaps: "narrow", ...more } })
const group = (fields: any[], count = 2, more = {}) => ({ type: "form", name: "g", layout: columns(count), fields, ...more })
const table = (more = {}) => ({ type: "table", name: "t", label: "Orders", fields: ["a", "b"].map(name => string(name)), layout: { xs: { formatter: "table", columns: [{ field: "a", visible: true }, { field: "b", visible: true }] } }, addRows: true, ...more })

/** All fields with a control of their own. */
const FIELDS = [
  ...["string", "text", "number", "range", "search", "date", "time", "color", "duration", "locale"].map(type => ({ type })),
  ...["select", "combobox", "list", "checkboxes", "multipleChoice"].map(type => ({ type, options: OPTIONS })),
  ...["checkbox", "switch"].map(type => ({ type, controlLabel: "Yes" })),
  { type: "toggle", buttons: [{ name: "l", text: "Left" }, { name: "r", text: "Right" }] },
  { type: "scale", minLabel: "Bad", maxLabel: "Good" },
  { type: "grid", rows: [{ label: "Monday", value: "m" }], columns: OPTIONS },
  { type: "numberUnit", units: ["px", "em"], buttons: [{ name: "px", text: "px" }, { name: "em", text: "em" }] },
  { type: "repeatingSection", fields: [{ type: "string", name: "x", label: "X" }], min: 1 },
  { type: "upload" }
].map((field, i) => ({ name: "f" + i, label: field.type, helpText: i % 3 ? undefined : "This helps", ...field }))

function root(form: Form): ShadowRoot {
  return form.firstElementChild!.shadowRoot!
}

const all = (form: Form, selector: string) => [...root(form).querySelectorAll<HTMLElement>(selector)]
const text = (form: Form, path: string) => query<HTMLElement>(form, path, ".lfet>div")
const control = (form: Form, path: string) => query<HTMLElement>(form, path, ".lfw>section, .lfw>.ib, .lfw>:not(.lfl, .lfet, .lfht)").getBoundingClientRect()

/** Position and size of everything except for the messages. */
function boxes(form: Form): string[] {
  return all(form, "*").filter(element => !element.closest(".lfet") && element.getClientRects().length).map(element => {
    const { x, y, width, height } = element.getBoundingClientRect()
    return [element.localName, x, y, width, height].join(" ")
  })
}

/** Everything that can be scrolled, and how far. */
function scrollable(form: Form): string[] {
  return all(form, "*").filter(element => /auto|scroll/.test(getComputedStyle(element).overflowY + getComputedStyle(element).overflowX) && (element.scrollHeight > element.clientHeight || element.scrollWidth > element.clientWidth)).map(({ localName, className, scrollHeight, scrollWidth }) => [localName, className, scrollHeight, scrollWidth].join(" "))
}

/** Waits until the messages have been placed, which happens before a frame is drawn. */
async function placed(form: Form) {
  await settled(form)
  for (let i = 0; i < 3; i++) {
    await new Promise(resolve => requestAnimationFrame(resolve))
  }
  finishAnimations(form)
}

/** Shows errors without moving the focus. */
async function showErrors(form: Form, errors?: { [path: string]: string }) {
  form.focusFirstError = () => false
  if (errors) {
    form.setCustomValidity(new InvalidErrors(Object.entries(errors).map(([path, message]) => [path, new InvalidError(message, true)])))
  } else {
    form.reportValidity()
  }
  await placed(form)
}

const CANVAS = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true })!

/** The color that is left if all these are painted on each other. */
function paint(...colors: string[]): number[] {
  CANVAS.clearRect(0, 0, 1, 1)
  colors.forEach(color => {
    CANVAS.fillStyle = color
    CANVAS.fillRect(0, 0, 1, 1)
  })
  return [...CANVAS.getImageData(0, 0, 1, 1).data]
}

function luminance([red, green, blue]: number[]): number {
  const [r, g, b] = [red, green, blue].map(value => value / 255).map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** The contrast between the text of a message and its background, see https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio */
function contrast(message: HTMLElement): number {
  const { color, webkitTextFillColor, backgroundColor, backgroundImage } = getComputedStyle(message)
  // Below the background of the form is the opposite of its text
  const { content, filter, backgroundColor: base } = getComputedStyle(message, "::before")
  expect([content, filter, base]).to.deep.equal(['""', "grayscale(1) contrast(99) brightness(0.88) invert(1)", color])
  const [red, green, blue, alpha] = paint(color)
  expect(alpha, "nothing shines through").to.equal(255)
  const tint = backgroundImage.match(/(color\([^)]*\)|rgba?\([^)]*\))/)
  const background = paint(0.2126 * red + 0.7152 * green + 0.0722 * blue < 127.5 ? "#ffffff" : "#1f1f1f", backgroundColor, ...tint ? [tint[1]] : [])
  const [light, dark] = [luminance(paint(webkitTextFillColor)), luminance(background)].sort((a, b) => b - a)
  return (light + 0.05) / (dark + 0.05)
}

/** Whether two messages lie on each other. */
function overlap(a: Element, b: Element): boolean {
  const [r, s] = [a.getBoundingClientRect(), b.getBoundingClientRect()]
  return r.left < s.right - 0.5 && r.right > s.left + 0.5 && r.top < s.bottom - 0.5 && r.bottom > s.top + 0.5
}

/** A scrolled area around the form. */
function scrolledArea(form: Form, style: string): HTMLElement {
  const area = document.createElement("div")
  area.style.cssText = "overflow:auto;" + style
  form.before(area)
  area.append(form)
  return area
}

describe("messages of errors as pills", () => {
  it("nothing moves or changes its size", async () => {
    const form = await createForm([group(FIELDS)])
    const before = boxes(form), scrolled = scrollable(form)
    await showErrors(form, Object.fromEntries(FIELDS.map(({ name }, i) => ["g." + name, i % 4 ? "Not possible" : LONG])))
    expect(all(form, ".lfet").length).to.equal(FIELDS.length)
    expect(boxes(form)).to.deep.equal(before)
    expect(scrollable(form), "no new scroll bars").to.deep.equal(scrolled)
  })

  it("a message is directly below the control, at its start", async () => {
    for (const dir of ["ltr", "rtl"]) {
      document.documentElement.dir = dir
      try {
        const form = await createForm([group([string("a"), string("b", { helpText: "This helps" }), string("c"), string("d")])])
        await showErrors(form)
        for (const name of ["a", "b"]) {
          const message = text(form, "g." + name).getBoundingClientRect(), field = control(form, "g." + name)
          expect(message.top - field.bottom, dir).to.be.within(2, 4)
          expect(dir == "ltr" ? message.left - field.left : field.right - message.right, dir).to.be.within(-0.5, 0.5)
          expect(message.width, "as wide as its text").to.be.lessThan(field.width)
        }
        expect(text(form, "g.b").getBoundingClientRect().bottom, "on top of the help text").to.be.greaterThan(query(form, "g.b", ".lfht").getBoundingClientRect().top + 10)
      } finally {
        document.documentElement.removeAttribute("dir")
      }
    }
  })

  it("does not catch clicks", async () => {
    const form = await createForm([group([string("a"), string("b")], 1)])
    await showErrors(form)
    const { left, right, top, bottom } = text(form, "g.a").getBoundingClientRect()
    const hit = root(form).elementFromPoint((left + right) / 2, (top + bottom) / 2)!
    expect(hit.closest(".lfet")).to.be.null
    expect(find(form, "g.b").contains(hit), "what is below").to.be.true
  })

  it("can be read in light and dark forms", async () => {
    const dark = { mode: "dark", colors: { dark: { "--formsey-color": "#e5e7eb", "--formsey-background": "#1f2226" } } }
    const error = (settings: any, color: string) => ({ ...settings, fonts: { "--formsey-error-text-color": color } })
    const themes: { [name: string]: Settings } = {
      "no settings": {}, dark: dark as Settings,
      "light with another color": error({ colors: { light: { "--formsey-color": "#1f2933", "--formsey-background": "#ffffff" } } }, "#dc2626"),
      "dark with another color": error(dark, "#dc2626"),
      "dark with a light color": error(dark, "#fca5a5"),
      "colored background": { colors: { light: { "--formsey-color": "#222222", "--formsey-background": "#f3f4f6" } } },
      "grey background": { colors: { light: { "--formsey-color": "#111111", "--formsey-background": "#9ca3af" } } },
      "orange errors": error({ colors: { light: { "--formsey-color": "#1f2933", "--formsey-background": "#ffffff" } } }, "#f59e0b"),
      "dark grey": { mode: "dark", colors: { dark: { "--formsey-color": "#d1d5db", "--formsey-background": "#374151" } } } as Settings,
      "no background": { colors: { light: { "--formsey-color": "#eeeeee" } } },
      "translucent background": { mode: "dark", colors: { dark: { "--formsey-color": "#eeeeee", "--formsey-background": "transparent" } } } as Settings
    }
    for (const [name, settings] of Object.entries(themes)) {
      const form = await createForm([string("a"), string("b")], {}, "native", settings)
      await showErrors(form)
      expect(contrast(text(form, "a")), name).to.be.at.least(4.5)
      if (!/grey|orange|translucent|no background/.test(name)) {
        // The labels of the others are not easy to read
        await accessible(form)
      }
    }
  })

  it("the look can be changed with variables", async () => {
    const form = await createForm([string("a"), string("b")], {}, "native", {
      colors: { light: { "--formsey-error-pill-color": "white", "--formsey-error-pill-background": "rgb(150, 0, 0)" } },
      fonts: { "--formsey-error-pill-font": "bold 20px serif" },
      spacing: { "--formsey-error-pill-border": "2px solid black", "--formsey-error-pill-radius": "5px", "--formsey-error-pill-padding": "6px", "--formsey-error-pill-shadow": "none", "--formsey-error-pill-gap": "4px" }
    })
    await showErrors(form)
    const style = getComputedStyle(text(form, "a"))
    expect([style.webkitTextFillColor, style.backgroundColor, style.backgroundImage, style.fontSize, style.borderTopWidth, style.borderTopLeftRadius, style.paddingLeft, style.boxShadow]).to.deep.equal(["rgb(255, 255, 255)", "rgb(150, 0, 0)", "none", "20px", "2px", "5px", "6px", "none"])
    expect(text(form, "a").getBoundingClientRect().top - control(form, "a").bottom).to.be.within(3.5, 4.5)
  })

  it("a long message is cut off until the user is in the field", async () => {
    const form = await createForm([group([string("a", { customValidity: LONG }), string("b"), string("c", { customValidity: LONG }), string("d")], 4)])
    form.style.cssText = "display:block;width:500px"
    const before = boxes(form)
    await showErrors(form)
    const message = text(form, "g.a"), field = control(form, "g.a")
    expect(message.scrollWidth, "cut off").to.be.greaterThan(message.clientWidth)
    expect(message.getBoundingClientRect().width).to.be.at.most(field.width + 0.5)
    expect(message.offsetHeight, "a single line").to.be.lessThan(30)
    for (const name of ["a", "c"]) {
      query(form, "g." + name, "input").focus()
      await placed(form)
      const whole = text(form, "g." + name), { left, right } = whole.getBoundingClientRect(), around = form.getBoundingClientRect()
      expect(whole.scrollWidth, "the whole text").to.be.at.most(whole.clientWidth)
      expect(whole.offsetHeight).to.be.greaterThan(30)
      expect(right - left, "wider than the field").to.be.greaterThan(field.width)
      expect(left, "not outside of the form").to.be.at.least(around.left - 0.5)
      expect(right).to.be.at.most(around.right + 0.5)
      expect(boxes(form)).to.deep.equal(before)
    }
  })

  it("does not hide the field the user is in", async () => {
    const form = await createForm([group([string("a"), string("b")], 1)])
    await showErrors(form)
    const opacity = (name: string) => getComputedStyle(text(form, "g." + name)).opacity
    expect(opacity("a")).to.equal("1")
    query(form, "g.b", "input").focus()
    await placed(form)
    expect(opacity("a"), "covers the label").to.equal("0")
    expect(opacity("b")).to.equal("1")
    query(form, "g.a", "input").focus()
    await placed(form)
    expect(opacity("a")).to.equal("1")
    expect(opacity("b")).to.equal("1")
  })

  it("first and last field of a scrolled area", async () => {
    const form = await createForm([group(["a", "b", "c", "d", "e"].map(name => string(name)), 1)])
    const area = document.createElement("div")
    area.style.cssText = "height:180px;overflow:auto"
    form.before(area)
    area.append(form)
    await placed(form)
    const before = boxes(form), height = area.scrollHeight
    // The focus moves to the first error
    form.reportValidity()
    await placed(form)
    const { top, bottom } = area.getBoundingClientRect()
    let message = text(form, "g.a").getBoundingClientRect()
    expect(message.top).to.be.at.least(control(form, "g.a").bottom)
    expect(message.bottom, "visible").to.be.at.most(bottom)
    expect(boxes(form)).to.deep.equal(before)
    expect(area.scrollHeight, "nothing more to scroll").to.equal(height)
    area.scrollTop = height
    await placed(form)
    message = text(form, "g.e").getBoundingClientRect()
    expect(message.top).to.be.at.least(top)
    expect(message.bottom, "completely visible").to.be.at.most(bottom)
    const { bottom: end } = control(form, "g.e"), label = query(form, "g.e", ".lfl span, .lfl").getBoundingClientRect()
    expect(message.bottom <= control(form, "g.e").top || message.top >= end, "not on the control").to.be.true
    expect(message.left, "beside the label").to.be.greaterThan(label.left)
    area.remove()
  })

  it("the first error is scrolled into view with its message", async () => {
    const form = await createForm([group([string("a", { required: false }), string("b", { required: false }), string("c", { required: false }), string("d"), string("e"), string("f")], 1)])
    const area = document.createElement("div")
    area.style.cssText = "height:120px;overflow:auto"
    form.before(area)
    area.append(form)
    form.reportValidity()
    await placed(form)
    await waitUntil(() => area.scrollTop > 0)
    const { top, bottom } = area.getBoundingClientRect(), message = text(form, "g.d").getBoundingClientRect()
    expect(message.top).to.be.at.least(top)
    expect(message.bottom).to.be.at.most(bottom + 0.5)
    area.remove()
  })

  it("without any room the message has a line of its own", async () => {
    const form = await createForm([string("a", { label: undefined, ariaLabel: "A" })])
    const area = document.createElement("div")
    area.style.overflow = "hidden"
    form.before(area)
    area.append(form)
    await showErrors(form)
    const message = text(form, "a").getBoundingClientRect()
    expect(message.top).to.be.at.least(control(form, "a").bottom)
    expect(message.bottom).to.be.at.most(area.getBoundingClientRect().bottom)
    area.remove()
  })

  it("only the last message is above its control, beside the label", async () => {
    const name = "Name of the person"
    const form = await createForm([group([string("a"), string("b"), string("c", { label: name, customValidity: LONG })], 1)])
    const area = scrolledArea(form, "height:120px;width:420px")
    const before = boxes(form)
    await showErrors(form)
    const message = text(form, "g.c"), range = document.createRange()
    range.selectNodeContents(query(form, "g.c", ".lfl"))
    expect(["a", "b", "c"].map(name => text(form, "g." + name).getBoundingClientRect().top > control(form, "g." + name).top)).to.deep.equal([true, true, false])
    expect(message.scrollWidth, "cut off").to.be.greaterThan(message.clientWidth)
    expect(message.getBoundingClientRect().left, "the label can be read").to.be.greaterThan(range.getBoundingClientRect().right)
    expect(overlap(message, text(form, "g.b"))).to.be.false
    expect(boxes(form)).to.deep.equal(before)
    area.remove()
  })

  it("the last message gets a line of its own if there is no room beside the others", async () => {
    for (const [width, messages] of [[600, { a: LONG, b: LONG, c: LONG }], [600, { a: "Not possible", b: LONG, c: "Not possible" }], [200, { a: "Please enter a name", b: "Please enter a name", c: "Please enter a name" }]] as [number, { [name: string]: string }][]) {
      const form = await createForm([group(Object.keys(messages).map(name => string(name)), 1)])
      const area = scrolledArea(form, `height:120px;width:${width}px`)
      const label = query(form, "g.c", ".lfl").getBoundingClientRect().top
      await showErrors(form, Object.fromEntries(Object.entries(messages).map(([name, message]) => ["g." + name, message])))
      const pills = Object.keys(messages).map(name => text(form, "g." + name))
      expect(pills.map((pill, i) => pill.getBoundingClientRect().top - control(form, "g." + "abc"[i]).bottom > 0), "all below").to.deep.equal([true, true, true])
      expect(pills.some((pill, i) => pills.some((other, k) => k > i && overlap(pill, other)))).to.be.false
      expect(query(form, "g.c", ".lfl").getBoundingClientRect().top, "nothing before it moves").to.equal(label)
      area.remove()
    }
  })

  it("panes that can be resized", async () => {
    for (const type of ["horizontalSplitPanel", "verticalSplitPanel"]) {
      const form = await createForm([{ type, first: { fields: [string("a")] }, second: { fields: [string("b")] } }, string("c")])
      const before = boxes(form)
      await showErrors(form)
      for (const name of ["a", "b"]) {
        expect(text(form, name).getBoundingClientRect().top - control(form, name).bottom, type).to.be.within(2, 4)
      }
      expect(boxes(form)).to.deep.equal(before)
      const pane = root(form).querySelector<HTMLElement>("fs-splitter>.first")!
      expect(getComputedStyle(pane).overflow).to.equal("visible")
      await showErrors(form, {})
      form.value = { a: "1", b: "1", c: "1" }
      await settled(form)
      expect(form.reportValidity()).to.be.true
      await placed(form)
      expect(getComputedStyle(pane).overflow, "as before").to.equal("hidden")
    }
  })

  it("tabs keep their size", async () => {
    const form = await createForm([{ type: "tabs", name: "t", selections: ["one", "two"].map(name => ({ label: name, name, fields: [string("a")] })) }, string("c")])
    const before = boxes(form)
    await showErrors(form)
    expect(all(form, ".terr").length).to.equal(2)
    expect(boxes(form).filter(box => !box.startsWith("span"))).to.deep.equal(before.filter(box => !box.startsWith("span")))
  })

  it("the error of a dialog or popup is shown once", async () => {
    for (const type of ["dialogSection", "popupSection"]) {
      const form = await createForm([{ type, name: "x", label: "Details", trigger: { type: "button", text: "Open" }, fields: [string("a")] }, string("b")])
      await showErrors(form, { x: "Not possible" })
      const messages = all(form, ".lfet").filter(message => message.getClientRects().length)
      expect(messages.length, type).to.equal(1)
      expect(query(form, "x", "button").getAttribute("aria-describedby")).to.equal(messages[0].id)
    }
  })

  it("cells of a table", async () => {
    const form = await createForm([table(), string("z")], { t: { data: [{}, {}, {}] } })
    const before = boxes(form), scrolled = scrollable(form)
    await showErrors(form)
    const messages = all(form, "formsey-table .lfet>div")
    expect(messages.length).to.equal(6)
    expect(boxes(form)).to.deep.equal(before)
    expect(scrollable(form), "no new scroll bars").to.deep.equal(scrolled)
    messages.forEach(message => {
      const cell = message.closest(".lfw")!.querySelector("input")!.getBoundingClientRect(), { top, left, right } = message.getBoundingClientRect()
      expect(top, "not on the control").to.be.at.least(cell.bottom - 0.5)
      expect(right - left).to.be.at.most(cell.width + 0.5)
    })
  })

  it("cells of a scrolled table", async () => {
    const form = await createForm([table({ height: "110px" }), string("z")], { t: { data: [{}, {}, {}, {}, {}] } })
    const before = boxes(form), results = root(form).querySelector<HTMLElement>("formsey-table .results")!, height = results.scrollHeight
    await showErrors(form)
    expect(boxes(form)).to.deep.equal(before)
    expect(results.scrollHeight).to.equal(height)
    results.scrollTop = height
    await placed(form)
    const { top, bottom } = results.getBoundingClientRect(), message = all(form, "formsey-table .lfet>div").at(-1)!.getBoundingClientRect()
    expect(message.top).to.be.at.least(top)
    expect(message.bottom, "last row").to.be.at.most(bottom)
  })

  it("long messages in a scrolled table do not lie on each other", async () => {
    const form = await createForm([table({ height: "130px", fields: [string("a"), string("b", { customValidity: LONG })] }), string("z")], { t: { data: [{}, {}, {}, {}] } })
    form.style.cssText = "display:block;width:400px"
    const before = boxes(form)
    await showErrors(form)
    const messages = all(form, "formsey-table .lfet>div")
    expect(messages.length).to.equal(8)
    messages.forEach((message, i) => messages.slice(i + 1).forEach(other => expect(overlap(message, other)).to.be.false))
    expect(boxes(form)).to.deep.equal(before)
    // The whole text of the first row has no room above
    messages[1].closest(".lfw")!.querySelector("input")!.focus()
    await placed(form)
    const results = root(form).querySelector("formsey-table .results")!.getBoundingClientRect(), { top, bottom } = messages[1].getBoundingClientRect()
    expect(messages[1].scrollWidth).to.be.at.most(messages[1].clientWidth)
    expect(top).to.be.at.least(results.top)
    expect(bottom).to.be.at.most(results.bottom)
  })

  it("a table with a height is scrolled if rows are added", async () => {
    const form = await createForm([table({ height: "200px" }), string("z")], { t: { data: [{}, {}] } })
    await showErrors(form)
    const results = root(form).querySelector<HTMLElement>("formsey-table .results")!, add = root(form).querySelector<HTMLElement>("formsey-table .fs-add")!
    expect(getComputedStyle(results).overflowY, "nothing to scroll").to.equal("visible")
    for (let i = 0; i < 6; i++) {
      add.click()
      await settled(form)
    }
    await placed(form)
    expect(getComputedStyle(results).overflowY).to.equal("auto")
    expect(results.scrollHeight).to.be.greaterThan(results.clientHeight)
    const { left, right, top, bottom } = add.getBoundingClientRect()
    expect(add.contains(root(form).elementFromPoint((left + right) / 2, (top + bottom) / 2)), "can be clicked").to.be.true
  })

  it("the message of a table is directly below it", async () => {
    const form = await createForm([group([{ type: "text", name: "x", label: "x" }, table({ addRows: false })])])
    query(form, "g.x", "textarea").style.height = "300px"
    await placed(form)
    const before = boxes(form)
    await showErrors(form, { "g.t": "Not possible" })
    const results = root(form).querySelector("formsey-table .results")!.getBoundingClientRect()
    expect(text(form, "g.t").getBoundingClientRect().top - results.bottom).to.be.within(2, 4)
    expect(boxes(form)).to.deep.equal(before)
  })

  it("fields of a dialog", async () => {
    const form = await createForm([{ type: "dialogSection", name: "x", header: "Details", trigger: { type: "button", text: "Open" }, fields: [string("a"), string("b")], actions: [{ type: "button", name: "ok", text: "OK" }] }])
    query(form, "x", "button").click()
    await placed(form)
    const before = boxes(form)
    await showErrors(form, { "x.a": "Not possible", "x.b": LONG })
    expect(boxes(form)).to.deep.equal(before)
    const dialog = query(form, "x", "dialog").getBoundingClientRect()
    for (const name of ["a", "b"]) {
      const { top, bottom, left, right } = text(form, "x." + name).getBoundingClientRect()
      expect(top >= dialog.top && bottom <= dialog.bottom && left >= dialog.left && right <= dialog.right, name).to.be.true
    }
  })

  it("does not move with reduced motion", async () => {
    await emulateMedia({ reducedMotion: "reduce" })
    try {
      const form = await createForm([string("a"), string("b")])
      const before = boxes(form)
      await showErrors(form)
      expect(getComputedStyle(text(form, "a")).animationName).to.equal("none")
      expect(boxes(form)).to.deep.equal(before)
      form.style.setProperty("--formsey-error-layout", "line")
      await settled(form)
      expect(getComputedStyle(text(form, "a")).position, "still a choice").to.equal("static")
    } finally {
      await emulateMedia({ reducedMotion: "no-preference" })
    }
  })

  it("belongs to the control for screen readers", async () => {
    const form = await createForm([string("a", { helpText: "This helps" }), string("b")])
    expect(form.reportValidity()).to.be.false
    await placed(form)
    const input = query(form, "a", "input"), message = query<HTMLElement>(form, "a", ".lfet")
    expect(root(form).activeElement === input, "focus on the first error").to.be.true
    expect(input.getAttribute("aria-invalid")).to.equal("true")
    expect(input.getAttribute("aria-describedby")!.split(" ")).to.contain(message.id)
    expect(message.getAttribute("role")).to.equal("alert")
    await accessible(form)
  })
})

describe("messages of errors in lines of their own", () => {
  const fields = [group([string("a"), string("b", { helpText: "This helps" }), string("c"), string("d")])]

  /** The look before there were pills. */
  function expectLine(form: Form, path: string) {
    const message = query<HTMLElement>(form, path, ".lfet"), { position, padding, color, maxHeight, zIndex, pointerEvents } = getComputedStyle(message)
    expect({ position, padding, color, maxHeight, zIndex, pointerEvents }).to.deep.equal({ position: "static", padding: "8px", color: "rgb(185, 28, 28)", maxHeight: "none", zIndex: "auto", pointerEvents: "auto" })
    const inner = getComputedStyle(text(form, path))
    expect([inner.position, inner.padding, inner.backgroundColor, inner.backgroundImage, inner.borderTopWidth, inner.borderTopLeftRadius, inner.boxShadow, inner.whiteSpace, inner.overflow, inner.maxWidth, inner.color]).to.deep.equal(["static", "0px", "rgba(0, 0, 0, 0)", "none", "0px", "0px", "none", "normal", "visible", "none", "rgb(185, 28, 28)"])
    expect(message.getBoundingClientRect().top).to.be.closeTo(control(form, path).bottom, 1)
    expect(message.offsetHeight).to.equal(text(form, path).offsetHeight + 16)
  }

  it("with the settings", async () => {
    const form = await createForm(fields, {}, "native", LINE)
    const before = query(form, "g.c", ".lfl").getBoundingClientRect().top
    await showErrors(form)
    expectLine(form, "g.a")
    expectLine(form, "g.b")
    expect(query(form, "g.c", ".lfl").getBoundingClientRect().top - before, "makes room").to.equal(query<HTMLElement>(form, "g.a", ".lfet").offsetHeight)
    expect(getComputedStyle(query(form, "g.a", ".lfw")).overflow, "as everywhere").to.equal("hidden")
    await accessible(form)
  })

  it("with the style sheet of the page, also while errors are shown", async () => {
    const form = await createForm(fields)
    await showErrors(form)
    const pills = boxes(form)
    document.documentElement.style.setProperty("--formsey-error-layout", "line")
    try {
      await placed(form)
      expectLine(form, "g.a")
      expect(boxes(form)).not.to.deep.equal(pills)
      form.style.setProperty("--formsey-error-layout", "pill")
      await placed(form)
      expect(boxes(form), "part of the page").to.deep.equal(pills)
      expect(getComputedStyle(text(form, "g.a")).position).to.equal("absolute")
      form.style.removeProperty("--formsey-error-layout")
      await placed(form)
      expectLine(form, "g.a")
    } finally {
      document.documentElement.style.removeProperty("--formsey-error-layout")
    }
    await placed(form)
    expect(boxes(form)).to.deep.equal(pills)
  })

  it("changes with the settings while errors are shown", async () => {
    const form = await createForm([...fields, table()], { t: { data: [{}, {}] } })
    await showErrors(form)
    const pills = boxes(form)
    form.settings = LINE
    await placed(form)
    expectLine(form, "g.a")
    expectLine(form, "g.b")
    expect(all(form, "formsey-table .lfet").every(message => message.offsetHeight > 0), "rows are higher").to.be.true
    form.settings = {}
    await placed(form)
    expect(boxes(form)).to.deep.equal(pills)
  })

  it("only in a part of the form", async () => {
    const form = await createForm([string("a"), group([string("b")], 1)])
    find(form, "g").style.setProperty("--formsey-error-layout", "line")
    await showErrors(form)
    expect(getComputedStyle(text(form, "a")).position).to.equal("absolute")
    expectLine(form, "g.b")
  })

  it("an unknown value is the default", async () => {
    const form = await createForm([string("a"), string("b")], {}, "native", { spacing: { "--formsey-error-layout": "something" } })
    await showErrors(form)
    expect(getComputedStyle(text(form, "a")).position).to.equal("absolute")
  })

  it("what a button could not do is always a line", async () => {
    const form = await createForm([{ type: "button", name: "save", text: "Save" }])
    form.addEventListener("click", e => (e as any).waitUntil?.(Promise.reject(new InvalidError("The disk is full"))))
    query(form, "save", "button").click()
    await waitUntil(() => find(form, "save").querySelector(".lfet"))
    const { position, whiteSpace } = getComputedStyle(text(form, "save"))
    expect([position, whiteSpace]).to.deep.equal(["static", "normal"])
    expect(query<HTMLElement>(form, "save", ".lfet").offsetHeight).to.be.greaterThan(20)
  })
})
