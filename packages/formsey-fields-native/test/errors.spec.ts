import type { Form, Settings } from "@formsey/core";
import { InvalidError, InvalidErrors } from "@formsey/core";
import { expect } from "@open-wc/testing";
import { emulateMedia, sendKeys, sendMouse } from "@web/test-runner-commands";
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
  { type: "upload" },
  { type: "imageUpload" }
].map((field, i) => ({ name: "f" + i, label: field.type, helpText: i % 3 ? undefined : "This helps", ...field }))

function root(form: Form): ShadowRoot {
  return form.firstElementChild!.shadowRoot!
}

const all = (form: Form, selector: string) => [...root(form).querySelectorAll<HTMLElement>(selector)]
const text = (form: Form, path: string) => query<HTMLElement>(form, path, ".lfet>div")
/** The messages of cells that can be seen. */
const tips = (form: Form) => all(form, ".lfet.open>div")
const input = (form: Form, row: number, column: number) => all(form, "formsey-table .rows>.row")[row].querySelectorAll("input")[column]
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

/** Whether a message contains more than can be seen. */
function isCutOff({ scrollWidth, clientWidth, scrollHeight, clientHeight }: HTMLElement): boolean {
  return scrollWidth > clientWidth || scrollHeight > clientHeight
}

/** Moves the mouse like a user, not in a single step. */
async function hover(element: Element) {
  const { left, top, width, height } = element.getBoundingClientRect(), x = Math.round(left + width / 2), y = Math.round(top + height / 2)
  await sendMouse({ type: "move", position: [x - 2, y] })
  await sendMouse({ type: "move", position: [x, y] })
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

  it("a long message has several lines and can be wider than its field", async () => {
    for (const dir of ["ltr", "rtl"]) {
      document.documentElement.dir = dir
      try {
        const form = await createForm([group([string("a", { customValidity: LONG }), string("b", { required: false }), string("c", { required: false }), string("d", { customValidity: LONG })], 4)])
        form.style.cssText = "display:block;width:700px"
        const before = boxes(form)
        await showErrors(form)
        const field = control(form, "g.a"), around = form.getBoundingClientRect()
        for (const name of ["a", "d"]) {
          const message = text(form, "g." + name), { left, right, height } = message.getBoundingClientRect()
          expect(isCutOff(message), dir).to.be.false
          expect(height, "several lines").to.be.within(35, 80)
          expect(parseFloat(getComputedStyle(message).borderTopLeftRadius), "corners like those of one line").to.be.lessThan(height / 2)
          expect(right - left, "wider than the field").to.be.within(field.width + 50, 330)
          expect(left, "not outside of the form").to.be.at.least(around.left - 0.5)
          expect(right).to.be.at.most(around.right + 0.5)
        }
        expect(overlap(text(form, "g.a"), text(form, "g.d"))).to.be.false
        expect(boxes(form)).to.deep.equal(before)
      } finally {
        document.documentElement.removeAttribute("dir")
      }
    }
  })

  it("is not wider than a large field or a small window", async () => {
    const form = await createForm([group([string("a"), string("b")], 1)])
    for (const width of [500, 200]) {
      form.style.cssText = `display:block;width:${width}px`
      await showErrors(form, { "g.a": LONG, "g.b": "x".repeat(200) })
      for (const name of ["a", "b"]) {
        const message = text(form, "g." + name)
        expect(message.getBoundingClientRect().width, name).to.be.at.most(control(form, "g." + name).width + 0.5)
        expect(isCutOff(message), name).to.be.false
      }
    }
  })

  it("messages of small fields side by side do not lie on each other", async () => {
    for (const dir of ["ltr", "rtl"]) {
      document.documentElement.dir = dir
      try {
        const form = await createForm([group(["a", "b", "c", "d"].map(name => string(name, { customValidity: LONG })), 4), string("z")])
        form.style.cssText = "display:block;width:500px"
        const before = boxes(form)
        await showErrors(form)
        const messages = ["a", "b", "c", "d"].map(name => text(form, "g." + name)), widths = messages.map(message => message.offsetWidth)
        messages.forEach((message, i) => {
          expect(isCutOff(message)).to.be.false
          expect(message.offsetWidth).to.be.at.least(Math.floor(control(form, "g.a").width))
          messages.slice(i + 1).forEach(other => expect(overlap(message, other), dir).to.be.false)
        })
        for (const [i, name] of ["a", "b", "c", "d"].entries()) {
          query(form, "g." + name, "input").focus()
          await placed(form)
          const { left, right, top } = messages[i].getBoundingClientRect(), around = form.getBoundingClientRect()
          expect(right - left, "as wide as is comfortable").to.be.greaterThan(widths[i] + 50)
          expect(left).to.be.at.least(around.left - 0.5)
          expect(right).to.be.at.most(around.right + 0.5)
          const zIndex = (message: HTMLElement) => +getComputedStyle(message.parentElement!).zIndex
          expect(messages.every(other => other === messages[i] || zIndex(other) < zIndex(messages[i])), "on top").to.be.true
          expect(top).to.be.at.least(control(form, "g." + name).bottom)
        }
        expect(boxes(form)).to.deep.equal(before)
      } finally {
        document.documentElement.removeAttribute("dir")
      }
    }
  })

  it("uses the room up to the next message", async () => {
    const form = await createForm([group([string("a", { customValidity: LONG }), string("b", { required: false }), string("c"), string("d")], 4)])
    form.style.cssText = "display:block;width:500px"
    await showErrors(form)
    const { left, right } = text(form, "g.a").getBoundingClientRect()
    expect(right - left).to.be.greaterThan(1.5 * control(form, "g.a").width)
    expect(right).to.be.at.most(text(form, "g.c").getBoundingClientRect().left)
  })

  it("the first one is on top if there are too many", async () => {
    const form = await createForm([group([string("a", { customValidity: LONG }), string("b", { customValidity: LONG })], 1)])
    form.style.cssText = "display:block;width:120px"
    await showErrors(form)
    const [a, b] = ["a", "b"].map(name => text(form, "g." + name))
    expect(overlap(a, b)).to.be.true
    expect(+getComputedStyle(a.parentElement!).zIndex).to.be.greaterThan(+getComputedStyle(b.parentElement!).zIndex)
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

  it("the mouse neither hides the field the user is in nor a message", async () => {
    const form = await createForm([group(["a", "b", "c", "d", "e", "f", "g", "h"].map(name => string(name, { label: undefined, customValidity: name == "a" ? LONG : "Please enter a name" })), 4)])
    form.style.cssText = "display:block;width:420px"
    await showErrors(form)
    const message = text(form, "g.a"), focused = query(form, "g.f", "input"), narrow = message.offsetWidth
    const state = () => [getComputedStyle(message).opacity, overlap(message, focused), message.offsetWidth > narrow]
    try {
      await hover(query(form, "g.a", "input"))
      await placed(form)
      expect(state(), "wider with the mouse").to.deep.equal(["1", true, true])
      focused.focus()
      await placed(form)
      expect(state(), "the mouse only lies there").to.deep.equal(["1", false, false])
      await hover(query(form, "g.b", "input"))
      await hover(query(form, "g.a", "input"))
      await placed(form)
      expect(state(), "not as wide as it could be").to.deep.equal(["1", false, false])
      focused.blur()
      await placed(form)
      await hover(query(form, "g.b", "input"))
      await hover(query(form, "g.a", "input"))
      await placed(form)
      expect(state()).to.deep.equal(["1", true, true])
    } finally {
      await sendMouse({ type: "move", position: [0, 0] })
    }
    await placed(form)
    expect(state()).to.deep.equal(["1", false, false])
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
    const form = await createForm([group([string("a"), string("b"), string("c", { label: name, customValidity: "Please enter the name of the person who can answer it" })], 1)])
    const area = scrolledArea(form, "height:120px;width:420px")
    const before = boxes(form)
    await showErrors(form)
    const message = text(form, "g.c"), range = document.createRange()
    range.selectNodeContents(query(form, "g.c", ".lfl"))
    expect(["a", "b", "c"].map(name => text(form, "g." + name).getBoundingClientRect().top > control(form, "g." + name).top)).to.deep.equal([true, true, false])
    expect(isCutOff(message)).to.be.false
    expect(message.offsetHeight, "two lines").to.be.greaterThan(30)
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

  describe("cells of a table", () => {
    const rows = (count: number) => ({ t: { data: Array.from({ length: count }, () => ({})) } })
    const long = [string("a"), string("b", { customValidity: LONG })]

    afterEach(() => sendMouse({ type: "move", position: [0, 0] }))

    it("only have a frame", async () => {
      for (const more of [{}, { height: "110px" }]) {
        const form = await createForm([table(more), string("z")], rows(4))
        const before = boxes(form), scrolled = scrollable(form)
        await showErrors(form)
        expect(all(form, "formsey-table .lfet>div").map(message => getComputedStyle(message).opacity)).to.deep.equal(Array(8).fill("0"))
        expect(getComputedStyle(input(form, 0, 0)).borderTopColor).to.equal("rgb(185, 28, 28)")
        expect(boxes(form)).to.deep.equal(before)
        expect(scrollable(form), "no new scroll bars").to.deep.equal(scrolled)
        expect(getComputedStyle(text(form, "z")).opacity, "other fields").to.equal("1")
        await accessible(form)
      }
    })

    it("show the message below the mouse, otherwise the one of the focus", async () => {
      const form = await createForm([table({ fields: long }), string("z")], rows(3))
      const before = boxes(form)
      await showErrors(form)
      const shown = async (row: number, column: number) => {
        await placed(form)
        expect(tips(form).length).to.equal(1)
        const [message] = tips(form), cell = input(form, row, column)
        expect(message.closest(".lfw")!.contains(cell), `row ${row}, column ${column}`).to.be.true
        expect(message.matches(":popover-open"), "on top of everything").to.be.true
        expect(getComputedStyle(message).opacity).to.equal("1")
        expect(isCutOff(message)).to.be.false
        expect(message.getBoundingClientRect().top - cell.getBoundingClientRect().bottom).to.be.within(2, 4)
        expect(boxes(form)).to.deep.equal(before)
      }
      await hover(input(form, 0, 0))
      await shown(0, 0)
      await hover(input(form, 1, 1))
      await shown(1, 1)
      input(form, 0, 0).focus()
      await shown(0, 0)
      await hover(input(form, 2, 1))
      await shown(2, 1)
      // The mouse only lies there
      await sendKeys({ press: "Tab" })
      await shown(0, 1)
      await hover(input(form, 2, 0))
      await shown(2, 0)
      await hover(query(form, "z", ".lfl"))
      await shown(0, 1)
      query(form, "z", "input").focus()
      await placed(form)
      expect(tips(form).length).to.equal(0)
    })

    it("the first error has the focus and its message", async () => {
      const form = await createForm([table(), string("z")], rows(2))
      expect(form.reportValidity()).to.be.false
      await placed(form)
      expect(root(form).activeElement === input(form, 0, 0)).to.be.true
      expect(tips(form).length).to.equal(1)
      // All of them can be announced, and they belong to their controls
      for (const cell of [input(form, 0, 0), input(form, 1, 1)]) {
        const message = root(form).getElementById(cell.getAttribute("aria-describedby")!)!
        expect(message.getAttribute("role")).to.equal("alert")
        expect(message.textContent).to.not.be.empty
        const { display, visibility } = getComputedStyle(message.firstElementChild!)
        expect([display, visibility]).to.deep.equal(["block", "visible"])
      }
      await accessible(form)
    })

    it("the message does not catch clicks", async () => {
      const form = await createForm([table(), string("z")], rows(3))
      await showErrors(form)
      await hover(input(form, 0, 0))
      await placed(form)
      const [message] = tips(form), below = input(form, 1, 0)
      expect(overlap(message, below)).to.be.true
      await hover(message)
      await placed(form)
      expect(tips(form)[0].closest(".row") === below.closest(".row"), "the one of the cell below").to.be.true
    })

    it("the message is not cut off by a scrolled table and hides with its cell", async () => {
      const form = await createForm([table({ height: "110px", fields: long }), string("z")], rows(6))
      await showErrors(form)
      const results = root(form).querySelector<HTMLElement>("formsey-table .results")!
      input(form, 0, 1).focus()
      await placed(form)
      expect(tips(form).length).to.equal(1)
      results.scrollTop = 1000
      await waitUntil(() => tips(form).length == 0)
      input(form, 5, 1).focus({ preventScroll: true })
      await placed(form)
      const { top, bottom, right } = tips(form)[0].getBoundingClientRect()
      expect(top).to.be.at.least(input(form, 5, 1).getBoundingClientRect().bottom)
      expect(bottom, "across the edge").to.be.greaterThan(results.getBoundingClientRect().bottom)
      expect(right).to.be.at.most(form.getBoundingClientRect().right + 0.5)
      results.scrollTop = 0
      await waitUntil(() => tips(form).length == 0)
    })

    it("the message is above the cell at the end of the window", async () => {
      const form = await createForm([table({ fields: long })], rows(1))
      form.style.cssText = "display:block;position:fixed;inset:auto 0 0;width:400px"
      await showErrors(form)
      input(form, 0, 1).focus()
      await placed(form)
      expect(tips(form)[0].getBoundingClientRect().bottom).to.be.at.most(input(form, 0, 1).getBoundingClientRect().top)
    })

    it("no message while a list is open", async () => {
      const form = await createForm([table({ fields: [{ type: "select", name: "a", label: "a", required: true, options: OPTIONS }, string("b")] })], rows(2))
      await showErrors(form)
      const button = root(form).querySelector<HTMLElement>("formsey-select button")!
      button.focus()
      await placed(form)
      expect(tips(form).length).to.equal(1)
      button.click()
      await waitUntil(() => root(form).querySelector(".popup") && tips(form).length == 0)
      await sendKeys({ press: "Escape" })
      await waitUntil(() => !root(form).querySelector(".popup") && tips(form).length == 1)
      // The mouse does not move between the two clicks
      const click = async () => {
        await sendMouse({ type: "down" })
        await sendMouse({ type: "up" })
      }
      await hover(button)
      await click()
      await waitUntil(() => root(form).querySelector(".popup") && tips(form).length == 0)
      // It would be a double click
      await new Promise(resolve => setTimeout(resolve, 600))
      await click()
      await waitUntil(() => !root(form).querySelector(".popup") && tips(form).length == 1)
    })

    it("no message on top of the menu of a button", async () => {
      const more = { type: "button", name: "b", label: "b", text: "More", buttonType: "menu", items: ["Open", "Copy", "Rename"].map(text => ({ text, name: text })) }
      const form = await createForm([table({ fields: [string("a", { customValidity: LONG }), more] })], rows(2))
      await showErrors(form)
      const button = root(form).querySelector<HTMLElement>("formsey-table formsey-button button")!
      button.click()
      await waitUntil(() => root(form).activeElement?.localName == "formsey-menu")
      await hover(input(form, 0, 0))
      await placed(form)
      expect(root(form).querySelector("formsey-menu"), "still open").to.exist
      expect(tips(form).length).to.equal(0)
      await sendKeys({ press: "Escape" })
      await waitUntil(() => !root(form).querySelector("formsey-menu"))
      await hover(input(form, 1, 0))
      await placed(form)
      expect(tips(form).length).to.equal(1)
    })

    it("the message moves with its cell", async () => {
      const form = await createForm([table(), string("z")], rows(2))
      expect(form.reportValidity()).to.be.false
      await placed(form)
      const distance = () => tips(form)[0].getBoundingClientRect().top - input(form, 0, 0).getBoundingClientRect().bottom
      const before = distance(), banner = document.createElement("div")
      for (const height of [60, 61, 20]) {
        banner.style.height = height + "px"
        document.body.prepend(banner)
        await waitUntil(() => Math.abs(distance() - before) < 0.5, height + "px above the form")
      }
      banner.remove()
      await waitUntil(() => Math.abs(distance() - before) < 0.5, "without it")
    })

    it("the message hides with a cell that is scrolled below a fixed column", async () => {
      const names = ["a", "b", "c", "d"]
      const form = await createForm([table({ fields: names.map(name => string(name)), layout: { xs: { formatter: "table", fixedColumns: 1, columns: names.map(field => ({ field, visible: true })) } } })], rows(2))
      form.style.cssText = "display:block;width:320px"
      await showErrors(form)
      const results = root(form).querySelector<HTMLElement>("formsey-table .results")!, fixed = root(form).querySelector("formsey-table .row>.fixed")!
      input(form, 0, 1).focus()
      await placed(form)
      expect(tips(form).length).to.equal(1)
      results.scrollLeft = input(form, 0, 1).closest(".cell")!.getBoundingClientRect().right - fixed.getBoundingClientRect().right
      await placed(form)
      const cell = input(form, 0, 1).getBoundingClientRect()
      expect(cell.right, "still within the table").to.be.greaterThan(results.getBoundingClientRect().left)
      expect(cell.right, "but covered").to.be.at.most(fixed.getBoundingClientRect().right)
      expect(tips(form).length).to.equal(0)
      input(form, 0, 0).focus({ preventScroll: true })
      await placed(form)
      expect(tips(form).length, "the fixed cell").to.equal(1)
    })

    it("the message disappears with the error", async () => {
      const form = await createForm([table(), string("z")], rows(2))
      expect(form.reportValidity()).to.be.false
      await placed(form)
      expect(tips(form).length).to.equal(1)
      await sendKeys({ type: "x" })
      await placed(form)
      expect(tips(form).length).to.equal(0)
      expect(all(form, "[popover]").length).to.equal(0)
    })

    it("fields of a popup in a cell are like everywhere else", async () => {
      const popup = { type: "popupSection", name: "b", label: "b", trigger: { text: "More" }, fields: [string("u"), string("v")] }
      const form = await createForm([table({ fields: [string("a"), popup] })], rows(1))
      root(form).querySelector<HTMLElement>("formsey-popup-section button")!.click()
      await placed(form)
      await showErrors(form)
      const messages = all(form, ".popup .lfet>div")
      expect(messages.map(message => getComputedStyle(message).opacity)).to.deep.equal(["1", "1"])
    })
  })

  it("cells of a repeated section show their messages all the time", async () => {
    const form = await createForm([{ type: "repeatingSection", name: "r", label: "Guests", fields: [string("a"), string("b")], layout: columns(2), min: 1 }], { r: [{}, {}] })
    await showErrors(form)
    expect(all(form, ".lfet>div").map(message => getComputedStyle(message).opacity)).to.deep.equal(Array(4).fill("1"))
  })

  it("a table with a height is scrolled if rows are added", async () => {
    const form = await createForm([table({ height: "200px" }), string("z")], { t: { data: [{}, {}] } })
    await showErrors(form)
    const results = root(form).querySelector<HTMLElement>("formsey-table .results")!, add = root(form).querySelector<HTMLElement>("formsey-table .fs-add")!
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
    await showErrors(form, { "x.a": LONG, "x.b": "Not possible" })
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
