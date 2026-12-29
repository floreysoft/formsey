import { expect } from "@open-wc/testing";
import { sendKeys, sendMouse } from "@web/test-runner-commands";
import "@formsey/fields-native";
import { accessible, createForm, find, query, record, settled, waitUntil } from "../../formsey-fields-native/test/helpers";
import { InsertVariableEvent, renderMarkdown, SignatureField, SourceCodeField, TemplateTextField } from "../index";
import { findReplacement, suggestVariables } from "../TemplateTextField";

describe("markdown", () => {
  it("removes everything that could run or imitate the page", () => {
    const html = renderMarkdown(`<img src=x onerror="alert(1)"><script>alert(1)</script><style>*{display:none}</style><form action="//evil"><input></form><p style="position:fixed" id="x" onclick="alert(1)">Text</p>

[link](javascript:alert(1)) <a href="data:text/html,x">data</a> <iframe src="//evil"></iframe>`)
    expect(html).not.to.match(/onerror|onclick|<script|<style|style=|<form|<input|<iframe|javascript:|data:text|id=/i)
    expect(html).to.contain("Text")
  })

  it("opens links in a new tab without access to the page", () => {
    expect(renderMarkdown("[Formsey](https://www.formsey.com)")).to.contain('target="_blank"').and.to.contain('rel="noopener nofollow"')
  })

  it("highlights known languages and shows unknown ones as text", () => {
    expect(renderMarkdown("```javascript\nconst a = 1\n```")).to.contain("hljs-keyword")
    expect(renderMarkdown("```nonsense\na < b\n```")).to.contain("a &lt; b")
  })

  it("shows the default or its value, but is not part of the form value", async () => {
    const form = await createForm([{ type: "markdown", default: "**bold**" }, { type: "markdown", name: "m", default: "default" }], { m: "# From the value" })
    const content = form.querySelector("formsey-styled-form")!.shadowRoot!.querySelectorAll(".content")
    expect(content[0].innerHTML).to.contain("<strong>bold</strong>")
    expect(content[1].textContent).to.contain("From the value")
    expect(form.value).to.deep.equal({ m: "# From the value" })
  })

  it("shows bold HTML", async () => {
    const form = await createForm([{ type: "markdown", default: "Some <b>bold</b> **text**" }])
    const content = form.querySelector("formsey-styled-form")!.shadowRoot!.querySelector(".content")!
    for (const bold of [content.querySelector("b")!, content.querySelector("strong")!]) expect(getComputedStyle(bold).fontWeight).to.equal("700")
  })
})

describe("signature", () => {
  /** A black square on the left. */
  function drawing(): string {
    const canvas = document.createElement("canvas")
    canvas.width = 200
    canvas.height = 100
    canvas.getContext("2d")!.fillRect(0, 0, 50, 100)
    return canvas.toDataURL()
  }
  const alpha = (form: any, x: number) => {
    const canvas = query<any>(form, "s", "canvas") as HTMLCanvasElement
    return canvas.getContext("2d")!.getImageData(x * devicePixelRatio, 20, 1, 1).data[3]
  }
  /** The image is loaded asynchronously, which takes a while on a slow computer. */
  const drawn = (form: any, message: string) => waitUntil(() => alpha(form, 20) > 200, message)

  it("displays a stored signature, also after a resize, and can be cleared", async () => {
    const form = await createForm([{ type: "signature", name: "s", label: "Signature", width: "200px", height: "100px" }], { s: drawing() })
    await drawn(form, "the signature is not displayed")
    await accessible(form)
    expect(alpha(form, 150)).to.equal(0)
    query(form, "s", ".paper").style.width = "150px"
    await waitUntil(() => query<any>(form, "s", "canvas").width < 200 * devicePixelRatio, "the canvas keeps its size")
    await drawn(form, "the signature is not displayed after a resize")
    expect(form.value.s).to.equal(drawing())
    query(form, "s", ".clear").click()
    await settled(form)
    expect(form.value.s).to.be.undefined
    expect(alpha(form, 20)).to.equal(0)
  })

  it("is a sheet of paper in the middle of the field, which is not wider than the field", async () => {
    const box = (form: any, selector: string) => query(form, "s", selector).getBoundingClientRect()
    for (const [width, size, definition] of [[800, 480, {}], [300, 300, {}], [800, 800, { width: "100%" }], [800, 200, { width: "200px", height: "80px" }]] as [number, number, any][]) {
      const form = await createForm([{ type: "signature", name: "s", ...definition }])
      form.style.cssText = `display:block;width:${width}px`
      await settled(form)
      const field = box(form, ".input"), paper = box(form, ".paper"), canvas = box(form, "canvas")
      expect(field.width).to.equal(width)
      const { paddingLeft, paddingRight } = getComputedStyle(query(form, "s", ".input"))
      expect(paper.width).to.equal(Math.min(size, width - parseFloat(paddingLeft) - parseFloat(paddingRight) - 2))
      expect(paper.height).to.equal(definition.height ? 80 : 160)
      expect(paper.left - field.left).to.be.closeTo(field.right - paper.right, 1)
      expect([canvas.x, canvas.y, canvas.width, canvas.height]).to.deep.equal([paper.x, paper.y, paper.width, paper.height])
    }
  })

  it("shows a signature of other proportions in the middle", async () => {
    const form = await createForm([{ type: "signature", name: "s", width: "400px", height: "100px" }], { s: drawing() })
    form.style.cssText = "display:block;width:600px"
    await waitUntil(() => alpha(form, 120) > 200, "the signature is not displayed")
    expect([90, 160].map(x => alpha(form, x))).to.deep.equal([0, 0])
  })

  it("draws below the pointer and only exports the strokes, in dark forms as well", async () => {
    const form = await createForm([{ type: "signature", name: "s", width: "200px", height: "100px" }], undefined, "native", { mode: "dark" })
    form.style.cssText = "display:block;width:500px"
    await settled(form)
    expect(getComputedStyle(query(form, "s", ".paper")).backgroundColor).to.equal("rgb(255, 255, 255)")
    const { left, top } = query(form, "s", "canvas").getBoundingClientRect()
    await sendMouse({ type: "move", position: [Math.round(left) + 50, Math.round(top) + 20] })
    await sendMouse({ type: "down" })
    await sendMouse({ type: "move", position: [Math.round(left) + 80, Math.round(top) + 20] })
    await sendMouse({ type: "move", position: [Math.round(left) + 120, Math.round(top) + 20] })
    await sendMouse({ type: "up" })
    await settled(form)
    const image = new Image()
    image.src = form.value.s
    await image.decode()
    const canvas = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height })
    const context = canvas.getContext("2d")!
    context.drawImage(image, 0, 0)
    const pixel = (x: number, y: number) => [...context.getImageData(x * devicePixelRatio, y * devicePixelRatio, 1, 1).data]
    const stroke = pixel(80, 20)
    expect(stroke[3], "below the pointer").to.be.greaterThan(100)
    expect(Math.max(...stroke.slice(0, 3)), "a dark pen").to.be.lessThan(60)
    for (const [x, y] of [[30, 20], [150, 20], [80, 40], [100, 78]]) {
      expect(pixel(x, y)[3], "transparent").to.equal(0)
    }
  })

  it("is empty until something has been drawn", async () => {
    const form = await createForm([{ type: "signature", name: "s", required: true }])
    expect(form.checkValidity()).to.be.false
    const canvas = find<SignatureField>(form, "s").canvas!
    const { left, top } = canvas.getBoundingClientRect()
    const pointer = (target: EventTarget, type: string, x: number, buttons = 1) => target.dispatchEvent(new PointerEvent(type, { bubbles: true, composed: true, cancelable: true, isPrimary: true, pointerId: 1, button: 0, buttons, clientX: left + x, clientY: top + 10, pressure: 0.5 }))
    pointer(canvas, "pointerdown", 10)
    pointer(canvas, "pointermove", 30)
    pointer(canvas, "pointermove", 60)
    pointer(canvas, "pointerup", 60, 0)
    await settled(form)
    expect(form.value?.s).to.match(/^data:image\/png/)
    expect(form.checkValidity()).to.be.true
  })
})

describe("source code", () => {
  it("shows the value and reports changes", async () => {
    const form = await createForm([{ type: "sourceCode", name: "c", label: "Code", height: 200 }], { c: "a" })
    const editor = find<SourceCodeField>(form, "c").editor!
    expect(editor.value).to.equal("a")
    const inputs = record(form, "input")
    editor.dispatchEvent(new CustomEvent("change", { detail: { value: "ab" } }))
    expect(inputs).to.deep.equal([{ name: "c", value: { c: "ab" } }])
    expect(getComputedStyle(editor).minHeight).to.equal("200px")
  })

  for (const anonymous of [false, true]) {
    it(`keeps what is typed in ${anonymous ? "an anonymous" : "a"} form`, async () => {
      const form = await createForm([{ type: "sourceCode", name: "c", label: "Code" }, { type: "string", name: "other" }], { other: "x" })
      form.anonymous = anonymous
      await settled(form)
      const field = form.querySelector("formsey-styled-form")!.shadowRoot!.querySelector<SourceCodeField>("formsey-sourcecode")!
      const editor = field.editor as any
      await waitUntil(() => editor.editor)
      const inputs = record(form, "input")
      editor.focus()
      await sendKeys({ type: "abc" })
      await settled(form)
      expect(editor.editor.getValue()).to.equal("abc")
      expect(field.value).to.equal("abc")
      expect(inputs.at(-1).value).to.deep.equal(anonymous ? "abc" : { c: "abc", other: "x" })
    })
  }
})

describe("full screen", () => {
  const open = async (properties: object = {}) => {
    const form = await createForm([{ type: "dialogSection", name: "d", trigger: { type: "button", text: "Open" }, fields: [{ type: "sourceCode", name: "c", label: "Code", fullscreen: true, ...properties }, { type: "string", name: "s" }], actions: [{ name: "ok", text: "OK" }] }], { d: { c: "a" } })
    const dialog = find<any>(form, "d")
    await dialog.open()
    await settled(form)
    const field = find<SourceCodeField>(form, "d.c")
    await waitUntil(() => (field.editor as any).editor)
    return { form, dialog, field, ace: (field.editor as any).editor, button: () => field.querySelector<HTMLElement>(".ceb")! }
  }

  it("covers the window from within a dialog, keeps the text and its place", async () => {
    const { form, dialog, field, ace, button } = await open({ height: 200 })
    const next = query(form, "d.s", "input")
    const height = field.offsetHeight
    expect(button().title).to.equal("Full screen")
    await accessible(form)
    ace.focus()
    await sendKeys({ type: "b" })
    button().click()
    await settled(form)
    const { x, y, width, height: full } = field.editor!.getBoundingClientRect()
    expect([x, y, width, full]).to.deep.equal([0, 0, innerWidth, innerHeight])
    expect(field.offsetHeight, "place in the form").to.equal(height)
    expect((field.editor as any).editor === ace, "same editor").to.be.true
    await waitUntil(() => ace.renderer.$size.height >= innerHeight - 2, "Ace has the new size")
    expect(ace.isFocused()).to.be.true
    expect(button().title).to.equal("Exit full screen")
    await sendKeys({ type: "c" })
    await sendKeys({ press: "Escape" })
    await settled(form)
    expect(field.editor!.offsetHeight).to.equal(200)
    expect(field.offsetHeight).to.equal(height)
    expect(dialog.visible, "the dialog stays open").to.be.true
    expect(form.value.d.c).to.contain("b").and.to.contain("c")
    expect(next.isConnected).to.be.true
  })

  it("closes the search first", async () => {
    const { form, field, ace, button } = await open()
    button().click()
    await settled(form)
    ace.execCommand("find")
    await waitUntil(() => ace.searchBox?.active, "search")
    await sendKeys({ press: "Escape" })
    expect(ace.searchBox.active).to.not.be.ok
    expect(field.querySelector(":popover-open")).to.exist
    await sendKeys({ press: "Escape" })
    await settled(form)
    expect(field.querySelector(":popover-open")).to.not.exist
  })

  it("is visible after it has been moved while it covered the window", async () => {
    const form = await createForm([{ type: "sourceCode", name: "c", fullscreen: true }], { c: "a" })
    const field = find<SourceCodeField>(form, "c")
    await field.toggleFullscreen()
    const box = document.createElement("div")
    form.parentElement!.append(box)
    box.append(form)
    await settled(form)
    expect(field.editor!.offsetHeight).to.equal(150)
    await field.toggleFullscreen()
    expect(field.editor!.offsetHeight).to.equal(innerHeight)
  })

  it("is not offered for a single line or unless it is wanted", async () => {
    const form = await createForm([{ type: "templateText", name: "a", fullscreen: true }, { type: "templateText", name: "b", fullscreen: true, height: 80 }, { type: "sourceCode", name: "c" }])
    expect(["a", "b", "c"].map(name => !!find(form, name).querySelector(".ceb"))).to.deep.equal([false, true, false])
  })
})

describe("text with variables", () => {
  it("replaces the braces around a variable instead of doubling them", () => {
    // | is the cursor, the word before it has been completed
    const insert = (text: string, name = "customer.name") => {
      const column = text.indexOf("|")
      const line = text.replace("|", "")
      const { start, end, nameOnly } = findReplacement(line, column, line.slice(0, column).match(/[\w$]*$/)![0].length, name)
      return line.slice(0, start) + (nameOnly ? name : "${" + name + "}") + line.slice(end)
    }
    const cases = {
      "Hi cust|": "Hi ${customer.name}",
      "Hi cust| there": "Hi ${customer.name} there",
      "Hi ${cust|": "Hi ${customer.name}",
      "Hi ${cust|}!": "Hi ${customer.name}!",
      "Hi ${ cust| }!": "Hi ${customer.name}!",
      "Hi ${cust| there": "Hi ${customer.name} there",
      "Hi ${cust| and ${b}": "Hi ${customer.name} and ${b}",
      "${a} cust|": "${a} ${customer.name}",
      "${a}${cust|}": "${a}${customer.name}",
      "Hi customer.na|": "Hi ${customer.name}",
      "Hi ${customer.na|}": "Hi ${customer.name}",
      "See.na|": "See.${customer.name}",
      "${cust|omer.id}": "${customer.name}",
      "${if cust|}yes${end}": "${if customer.name}yes${end}",
      "${cust|;date}": "${customer.name;date}"
    }
    for (const [text, expected] of Object.entries(cases)) expect(insert(text), text).to.equal(expected)
  })

  it("suggests variables", () => {
    expect(suggestVariables(["orders[].customer", "customer.name", "customer", "x"], "cust")).to.deep.equal(["customer", "customer.name", "orders[].customer"])
    expect(suggestVariables(["a"], "")).to.deep.equal([])
  })

  const COMPLETIONS = ["customer.name", "country"]
  const ready = async (form: any) => {
    const { editor } = find<TemplateTextField>(form, "t") as any
    await waitUntil(() => editor.editor?.completers?.length == 1)
    return editor
  }
  /** Types the beginning of a name and chooses the first variable. */
  async function choose(editor: any, text: string) {
    editor.focus()
    await sendKeys({ type: text })
    await waitUntil(() => editor.editor.completer?.popup?.isOpen, "popup")
    await sendKeys({ press: "Enter" })
  }

  /** What the user sees and clicks at the first suggestion. */
  const clickSuggestion = async (editor: any) => {
    const list = editor.editor.completer.popup.container as HTMLElement
    const line = () => list.querySelector(".ace_line")?.getBoundingClientRect()
    // The lines are drawn after the list was opened
    await waitUntil(() => (line()?.height || 0) > 0, "list")
    const { left, top, height } = line()!
    let element: Element | null = document.elementFromPoint(left + 20, top + height / 2)
    while (element?.shadowRoot?.elementFromPoint(left + 20, top + height / 2) && element.shadowRoot.elementFromPoint(left + 20, top + height / 2) !== element) {
      element = element.shadowRoot.elementFromPoint(left + 20, top + height / 2)
    }
    expect(list.contains(element), "the list is in front").to.be.true
    expect(getComputedStyle(list).position).to.equal("fixed")
    await sendMouse({ type: "click", position: [Math.round(left + 20), Math.round(top + height / 2)] })
  }

  it("offers variables within a dialog and in full screen, where they can be clicked", async () => {
    const fields = [{ type: "templateText", name: "line", completions: COMPLETIONS }, { type: "templateText", name: "t", height: 80, fullscreen: true, completions: COMPLETIONS }]
    const form = await createForm([{ type: "dialogSection", name: "d", trigger: { type: "button", text: "Open" }, fields, actions: [{ name: "ok", text: "OK" }] }], { d: { line: "", t: "" } })
    const dialog = find<any>(form, "d")
    await dialog.open()
    await settled(form)
    for (const name of ["line", "t", "full screen", "t"]) {
      const field = find<TemplateTextField>(form, "d." + (name == "line" ? "line" : "t"))
      const editor = field.editor as any
      await waitUntil(() => editor.editor?.completers?.length == 1)
      if (name == "full screen" || field.querySelector(":popover-open")) await field.toggleFullscreen()
      editor.editor.setValue("")
      editor.editor.blur()
      editor.focus()
      await sendKeys({ type: "coun" })
      await waitUntil(() => editor.editor.completer?.popup?.isOpen, name + ": popup")
      await clickSuggestion(editor)
      await settled(form)
      expect(editor.editor.getValue(), name).to.equal("${country}")
    }
    expect(dialog.visible).to.be.true
  })

  it("shows a number as text", async () => {
    const form = await createForm([{ type: "templateText", name: "t" }], { t: 5 })
    expect((form.findField("t") as any).editor.value).to.equal("5")
  })

  it("offers variables and stays a single line", async () => {
    const form = await createForm([{ type: "templateText", name: "t", label: "Text", completions: COMPLETIONS }], { t: "" })
    const editor = await ready(form)
    await accessible(form)
    await choose(editor, "Hi ${cust")
    await sendKeys({ press: "Enter" })
    await settled(form)
    expect(form.value.t).to.equal("Hi ${customer.name}")
  })

  it("takes the variables of the context, and the application can insert something else", async () => {
    const form = await createForm([{ type: "templateText", name: "t", height: 80 }], { t: "" })
    form.context = { completions: COMPLETIONS }
    const editor = await ready(form)
    form.addEventListener("insertVariable", e => {
      const { name, insert } = (e as InsertVariableEvent).detail
      e.preventDefault()
      insert("<" + name + ">")
    })
    await choose(editor, "cou")
    await sendKeys({ press: "Enter" })
    await sendKeys({ type: "x" })
    await settled(form)
    expect(form.value.t).to.equal("<country>\nx")
  })

  it("is not larger than its text, dragging it would be slow, and shows all lines", async () => {
    const form = await createForm([{ type: "templateText", name: "t", height: 80 }], { t: "line\n".repeat(50) })
    const { editor } = await ready(form)
    const text = editor.container.querySelector(".ace_text-layer")
    await waitUntil(() => text.offsetHeight < 1000 && text.offsetWidth < 5000, "size")
    for (const container of [editor.container, text]) {
      container.classList.add("ace_hidpi")
      expect(getComputedStyle(text).contain).not.to.match(/strict|paint/)
      expect(getComputedStyle(text).overflow).to.equal("visible")
    }
  })

  it("does not mark a bracket as an error", async () => {
    const form = await createForm([{ type: "templateText", name: "t" }], { t: "name}" })
    const { editor } = await ready(form)
    editor.focus()
    editor.navigateLineEnd()
    await waitUntil(() => editor.container.querySelector(".ace_error_bracket"), "Ace marks the bracket")
    expect(getComputedStyle(editor.container.querySelector(".ace_error_bracket")).display).to.equal("none")
  })

  it("has the size and the text of other inputs, also after it has been moved", async () => {
    const form = await createForm([{ type: "string", name: "s", placeholder: "p" }, { type: "templateText", name: "t", placeholder: "p" }], undefined, "native",
      { fonts: { "--formsey-input-font": "15px monospace" }, spacing: { "--formsey-input-height": "40px", "--formsey-input-padding": "3px" } } as any)
    const input = query(form, "s", ".input")
    const parent = form.parentElement!
    for (const moved of [false, true]) {
      if (moved) {
        const box = document.createElement("div")
        parent.append(box)
        box.append(form)
        await settled(form)
      }
      const editor = await ready(form)
      expect(editor.offsetHeight).to.equal(input.offsetHeight)
      expect(getComputedStyle(editor).backgroundColor).to.equal(getComputedStyle(input).backgroundColor)
      expect(editor.editor.getOption("fontSize")).to.equal("15px")
      expect(editor.editor.getOption("maxLines")).to.equal(1)
      // Ace rounds the height of the line on scaled screens, the text must stay in the middle
      const { container, renderer } = editor.editor
      renderer.updateFull(true)
      expect(container.style.getPropertyValue("--formsey-ace-line")).to.equal(renderer.lineHeight + "px")
      expect(getComputedStyle(container.querySelector(".ace_line")).lineHeight).to.equal("normal")
      const top = parseFloat(getComputedStyle(container).top)
      container.style.setProperty("--formsey-ace-line", renderer.lineHeight + 1 + "px")
      expect(parseFloat(getComputedStyle(container).top) - top).to.be.closeTo(0.5, 0.01)
      expect(editor.editor.getHighlightActiveLine()).to.be.false
    }
  })
})
