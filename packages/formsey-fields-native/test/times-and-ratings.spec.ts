import type { Form } from "@formsey/core";
import { expect } from "@open-wc/testing";
import "../index";
import { accessible, createForm, find, OPTIONS, query, settled, type, waitUntil } from "./helpers";

describe("duration", () => {
  const inputs = (form: Form) => [...find(form, "d").querySelectorAll<HTMLInputElement>("input")]
  const texts = (form: Form) => inputs(form).map(input => input.value)

  it("shows and publishes hours, minutes and seconds", async () => {
    const form = await createForm([{ type: "duration", name: "d", label: "D" }], { d: "01:30:05" })
    expect(texts(form)).to.deep.equal(["1", "30", "5"])
    type(inputs(form)[1], "45")
    expect(form.value.d).to.equal("01:45:05")
  })

  it("does not fill what has been left out, and has no value if everything is empty", async () => {
    const form = await createForm([{ type: "duration", name: "d", label: "D" }])
    type(inputs(form)[1], "5")
    await settled(form)
    expect(form.value.d).to.equal("00:05:00")
    expect(texts(form)).to.deep.equal(["", "5", ""])
    type(inputs(form)[1], "")
    expect(form.value.d).to.be.undefined
  })

  it("accepts more than a day, but no more than 59 minutes", async () => {
    const form = await createForm([{ type: "duration", name: "d", label: "D" }], { d: "100:00:00" })
    expect(form.checkValidity()).to.be.true
    form.value = { d: "00:75:00" }
    await settled(form)
    expect(form.reportValidity()).to.be.false
    expect([...form.errors!.keys()]).to.deep.equal(["d"])
  })
})

describe("timer", () => {
  const now = Date.now
  const START = "2026-12-24T17:30:00.000Z"
  let time = 0

  const pass = async (form: Form, seconds: number) => {
    time += seconds * 1000
    await new Promise(resolve => setTimeout(resolve, 250))
    await settled(form)
  }

  beforeEach(() => {
    time = now()
    Date.now = () => time
  })

  afterEach(() => {
    Date.now = now
  })

  it("measures the time, can be paused and continued", async () => {
    const form = await createForm([{ type: "timer", name: "t", label: "T" }])
    const button = query(form, "t", "button")
    expect(form.value).to.be.undefined
    button.click()
    await settled(form)
    const { start, duration } = form.value.t
    expect(new Date(start).toISOString()).to.equal(start)
    expect(duration).to.equal("00:00:00")
    await pass(form, 65)
    expect(form.value.t).to.deep.equal({ start, duration: "00:01:05" })
    expect(query(form, "t", "input").value).to.equal("00:01:05")
    button.click()
    await pass(form, 100)
    expect(form.value.t.duration).to.equal("00:01:05")
    button.click()
    await pass(form, 5)
    expect(form.value.t).to.deep.equal({ start, duration: "00:01:10" })
    await accessible(form)
  })

  for (const [round, expected] of [["up", "00:30:00"], ["down", "00:15:00"], ["closest", "00:15:00"]]) {
    it(`rounds the value (${round}) but not the time shown`, async () => {
      const form = await createForm([{ type: "timer", name: "t", label: "T", roundBy: 900, round }])
      query(form, "t", "button").click()
      await pass(form, 1000)
      expect(form.value.t.duration).to.equal(expected)
      expect(query(form, "t", "input").value).to.equal("00:16:40")
      expect(query(form, "t", "output").textContent).to.equal(expected)
      await accessible(form)
    })
  }

  it("starts automatically and goes on from its value, but not if it is disabled", async () => {
    const form = await createForm([
      { type: "timer", name: "t", label: "T", autostart: true },
      { type: "timer", name: "u", label: "U", autostart: true, disabled: true }
    ], { t: { start: START, duration: "01:00:00" } })
    await pass(form, 3)
    expect(form.value).to.deep.equal({ t: { start: START, duration: "01:00:03" } })
  })

  it("only accepts times", async () => {
    const form = await createForm([{ type: "timer", name: "t", label: "T", editable: true }])
    const input = query(form, "t", "input")
    expect(input.readOnly).to.be.false
    type(input, "1:30")
    await settled(form)
    expect(input.value).to.equal("01:30:00")
    type(input, "nonsense")
    await settled(form)
    expect(input.value).to.equal("01:30:00")
    expect(form.value.t.duration).to.equal("01:30:00")
  })

  it("stops if the form gets another value", async () => {
    const form = await createForm([{ type: "timer", name: "t", label: "T" }])
    query(form, "t", "button").click()
    await pass(form, 5)
    form.value = {}
    await settled(form)
    await pass(form, 5)
    expect(form.value).to.deep.equal({})
    expect(query(form, "t", "input").value).to.equal("00:00:00")
  })
})

describe("scale and grid", () => {
  const rows = [{ label: "Monday", value: "mon" }, { label: "Tuesday", value: "tue" }]

  it("scale has a button for each number and accepts zero", async () => {
    const form = await createForm([{ type: "scale", name: "s", label: "S", min: 0, max: 3, minLabel: "Low", required: true }])
    const radios = [...find(form, "s").querySelectorAll<HTMLInputElement>("input")]
    expect(radios.map(radio => radio.value)).to.deep.equal(["0", "1", "2", "3"])
    expect(radios[0].getAttribute("aria-label")).to.equal("0, Low")
    expect(form.checkValidity()).to.be.false
    radios[0].click()
    expect(form.value).to.deep.equal({ s: 0 })
    expect(form.checkValidity()).to.be.true
  })

  it("grid keeps one answer per row", async () => {
    const form = await createForm([{ type: "grid", name: "g", label: "G", rows, columns: OPTIONS, required: true }])
    const radios = [...find(form, "g").querySelectorAll<HTMLInputElement>("input")]
    radios[4].click()
    expect(form.value).to.deep.equal({ g: { tue: "green" } })
    expect(form.checkValidity(), "a row is missing").to.be.false
    await settled(form)
    radios[0].click()
    await settled(form)
    radios[2].click()
    await settled(form)
    expect(form.value).to.deep.equal({ g: { mon: "blue", tue: "green" } })
    expect(radios.map(radio => radio.checked)).to.deep.equal([false, false, true, false, true, false])
    expect(form.checkValidity()).to.be.true
  })

  it("grid with checkboxes keeps the order of the columns", async () => {
    const form = await createForm([{ type: "grid", name: "g", label: "G", rows, columns: OPTIONS, multiselect: true }], { g: { mon: ["blue"] } })
    await accessible(form)
    const boxes = find(form, "g").querySelectorAll<HTMLInputElement>("input")
    expect(boxes[2].checked).to.be.true
    boxes[0].click()
    await settled(form)
    expect(form.value.g).to.deep.equal({ mon: ["red", "blue"] })
    boxes[0].click()
    await settled(form)
    boxes[2].click()
    expect(form.value.g).to.be.undefined
  })
})

describe("iframe", () => {
  it("embeds pages, but does not run scripts of an address", async () => {
    const form = await createForm([
      { type: "iframe", label: "Page", url: "about.html", width: "200", height: "50%", align: "right" },
      { type: "iframe", label: "Script", url: "javascript:alert(1)" }
    ])
    const frames = [...form.querySelector("formsey-styled-form")!.shadowRoot!.querySelectorAll("iframe")]
    expect(frames.map(frame => frame.title)).to.deep.equal(["Page"])
    expect(frames[0].src).to.equal(new URL("about.html", document.baseURI).href)
    expect(frames[0].style.width).to.equal("200px")
    expect(frames[0].style.marginLeft).to.equal("auto")
  })

  it("shows data addresses", async () => {
    const form = await createForm([])
    // Not loaded while it is hidden: pages of another origin sometimes keep the test runner from finishing
    form.style.display = "none"
    form.definition = { type: "form", fields: [{ type: "iframe", label: "Data", url: "data:text/html,x" }] } as any
    await settled(form)
    expect(form.querySelector("formsey-styled-form")!.shadowRoot!.querySelector("iframe")!.src).to.equal("data:text/html,x")
  })

  it("is as high as its content, if the browser may tell it", async () => {
    const url = URL.createObjectURL(new Blob(["<!DOCTYPE html><body style='margin:0'><div style='height:420px'></div>"], { type: "text/html" }))
    // Pages of the same server only, a blob is one
    const form = await createForm([{ type: "iframe", label: "Page", url: "about.html", height: "auto" }])
    const field = form.querySelector("formsey-styled-form")!.shadowRoot!.querySelector<any>("formsey-iframe")!
    const frame = field.querySelector("iframe") as HTMLIFrameElement
    // Does not wait until the page is painted
    frame.loading = "eager"
    frame.src = url
    await waitUntil(() => frame.offsetHeight == 420, "height of the content")
    frame.contentDocument!.querySelector("div")!.style.height = "100px"
    await waitUntil(() => frame.offsetHeight == 100, "smaller content")
    URL.revokeObjectURL(url)
  })

  it("has the default height if the page is not readable", async () => {
    const form = await createForm([{ type: "iframe", label: "Page", url: "about.html", height: "auto" }])
    const field = form.querySelector("formsey-styled-form")!.shadowRoot!.querySelector<any>("formsey-iframe")!
    const frame = field.querySelector("iframe") as HTMLIFrameElement
    // A sandbox makes it a page of another server
    frame.setAttribute("sandbox", "")
    frame.loading = "eager"
    let loaded = false
    // The first page can still be loading, that one is readable
    frame.addEventListener("load", () => loaded = frame.contentDocument === null)
    frame.src = "about.html?2"
    await waitUntil(() => loaded, "page")
    await settled(form)
    expect(frame.offsetHeight).to.equal(300)
  })
})
