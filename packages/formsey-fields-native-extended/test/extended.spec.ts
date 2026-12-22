import { expect, waitUntil } from "@open-wc/testing";
import { sendKeys } from "@web/test-runner-commands";
import "@formsey/fields-native";
import { accessible, createForm, find, query, record, settled } from "../../formsey-fields-native/test/helpers";
import { renderMarkdown, SignatureField, SourceCodeField } from "../index";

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
  const drawn = (form: any, message: string) => waitUntil(() => alpha(form, 20) > 200, message, { timeout: 4000 })

  it("displays a stored signature, also after a resize, and can be cleared", async () => {
    const form = await createForm([{ type: "signature", name: "s", label: "Signature", width: "200px", height: "100px" }], { s: drawing() })
    await drawn(form, "the signature is not displayed")
    await accessible(form)
    expect(alpha(form, 150)).to.equal(0)
    query(form, "s", ".input").style.width = "150px"
    await waitUntil(() => query<any>(form, "s", "canvas").width < 200 * devicePixelRatio, "the canvas keeps its size")
    await drawn(form, "the signature is not displayed after a resize")
    expect(form.value.s).to.equal(drawing())
    query(form, "s", ".clear").click()
    await settled(form)
    expect(form.value.s).to.be.undefined
    expect(alpha(form, 20)).to.equal(0)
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
