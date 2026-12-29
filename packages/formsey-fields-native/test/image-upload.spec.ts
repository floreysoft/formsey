import { expect } from "@open-wc/testing";
import { sendKeys } from "@web/test-runner-commands";
import "../index";
import type { ImageUploadField } from "../index";
import { accessible, createForm, find, finishAnimations, query, record, settled, waitUntil } from "./helpers";

const RED = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10'%3E%3Cpath d='M0 0h10v10H0z' fill='red'/%3E%3C/svg%3E"
const picture = (name = "a.svg", type = "image/svg+xml") => new File([decodeURIComponent(RED.split(",")[1])], name, { type })
const transfer = (...files: File[]) => {
  const data = new DataTransfer()
  files.forEach(file => data.items.add(file))
  return data
}
const create = (more = {}, value?: string) => createForm([{ type: "imageUpload", name: "p", label: "Logo", ...more }], value && { p: value })
const field = (form: any) => find<ImageUploadField>(form, "p")
const has = (form: any, selector: string) => !!field(form).querySelector(selector)
const message = (form: any) => field(form).querySelector(".lfet")?.textContent ?? ""

describe("image upload", () => {
  it("offers the whole area and keeps the picture as data URL", async () => {
    const form = await create()
    const area = query(form, "p", ".iu").getBoundingClientRect(), label = query(form, "p", ".drop").getBoundingClientRect()
    expect(area.height).to.equal(160)
    expect(label.width).to.be.closeTo(area.width, 2)
    expect(label.height).to.be.closeTo(area.height, 2)
    const changes = record(form, "change")
    const input = query(form, "p", "input")
    expect(input.accept).to.equal("image/*")
    input.files = transfer(picture()).files
    input.dispatchEvent(new Event("change", { bubbles: true }))
    await waitUntil(() => form.value?.p)
    expect(form.value.p).to.match(/^data:image\/svg/)
    expect(changes).to.have.length(1)
    await settled(form)
    expect(getComputedStyle(query(form, "p", ".picture")).objectFit).to.equal("cover")
    expect(query(form, "p", "input"), "the input keeps the focus").to.equal(input)
    await accessible(form)
  })

  it("shows the address of the value and removes it", async () => {
    const form = await create({ fit: "contain", width: "200px", height: "100px", required: true }, RED)
    const image = query<HTMLImageElement>(form, "p", ".picture")
    expect(image.src).to.equal(RED)
    expect(image.alt).to.equal("Logo")
    expect(getComputedStyle(image).objectFit).to.equal("contain")
    expect(query<HTMLElement>(form, "p", ".iu").offsetWidth).to.equal(200)
    await sendKeys({ press: "Tab" })
    finishAnimations(form)
    expect(getComputedStyle(query(form, "p", ".tools")).opacity, "visible with the focus").not.to.equal("0")
    query(form, "p", ".remove").click()
    await settled(form)
    expect(form.value.p).to.be.undefined
    expect(has(form, ".picture, .remove")).to.be.false
    expect(form.checkValidity()).to.be.false
  })

  it("only offers what is allowed", async () => {
    expect(has(await create({ clearable: false }, RED), ".remove")).to.be.false
    for (const state of ["disabled", "readonly"]) {
      const form = await create({ [state]: true }, RED)
      expect(has(form, "input, button"), state).to.be.false
      await field(form).addFiles([picture()])
      expect(form.value.p).to.equal(RED)
    }
  })

  it("takes dropped and pasted pictures instead of the current one", async () => {
    const form = await create({}, RED)
    const area = query(form, "p", ".iu")
    area.dispatchEvent(new DragEvent("dragover", { bubbles: true, cancelable: true, dataTransfer: transfer(picture()) }))
    await settled(form)
    expect(area.matches(".over")).to.be.true
    area.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: transfer(picture("a.webp", "image/webp")) }))
    await waitUntil(() => form.value.p.startsWith("data:image/webp"))
    await settled(form)
    expect(area.matches(".over")).to.be.false
    query(form, "p", "input").dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: transfer(picture("b.png", "image/png")) }))
    await waitUntil(() => form.value.p.startsWith("data:image/png"))
  })

  it("refuses other files, large ones and more than one", async () => {
    const form = await create({ maxSize: 200 }, RED)
    await field(form).addFiles([new File(["x"], "a.txt", { type: "text/plain" }), new File(["x".repeat(300)], "big.png", { type: "image/png" })])
    await settled(form)
    expect(message(form)).to.contain("a.txt: this file type is not accepted").and.to.contain("big.png: the file is larger than 200 B")
    expect(form.value.p).to.equal(RED)
    expect(form.checkValidity(), "refused files do not block the form").to.be.true
    await field(form).addFiles([picture("1.png", "image/png"), picture("2.png", "image/png")])
    await settled(form)
    expect(form.value.p).to.match(/^data:image\/png/)
    expect(message(form)).to.contain("No more than 1")
  })

  it("shows a text instead of a picture that cannot be loaded, and the next one again", async () => {
    const form = await create({}, "data:image/png;base64,AAAA")
    await waitUntil(() => has(form, ".broken"))
    expect(has(form, "img")).to.be.false
    expect(has(form, ".remove")).to.be.true
    await accessible(form)
    form.value = { p: RED }
    await settled(form)
    expect(has(form, ".picture")).to.be.true
  })

  it("shows a default picture that is not part of the value", async () => {
    const form = await create({ label: undefined, placeholder: RED })
    expect(query<HTMLImageElement>(form, "p", ".default").src).to.equal(RED)
    expect(query(form, "p", "input").getAttribute("aria-label")).to.equal("p: Click to pick or drop a picture")
    expect(form.value?.p).to.be.undefined
  })

  describe("to a server", () => {
    const uploadUrl = "/test-uploads?path=file1&public=true"

    it("makes an address of the key", async () => {
      const key = "POST%7Cfile1%7Ctrue%7C1%7Cfile%7Ca.svg"
      for (const [keyUrl, address] of [["https://host/{key}?s=1", `https://host/${key}?s=1`], ["https://host/bucket/", "https://host/bucket/" + key], [undefined, "POST|file1|true|1|file|a.svg"]]) {
        const form = await create({ uploadUrl, keyUrl })
        await field(form).addFiles([picture()])
        await settled(form)
        expect(form.value.p).to.equal(address)
        expect(query<HTMLImageElement>(form, "p", ".picture").src, "not loaded again").to.match(/^blob:/)
      }
    })

    it("is invalid until the picture has arrived and keeps the previous one if it is cancelled", async () => {
      const form = await create({ uploadUrl }, RED)
      const done = field(form).addFiles([picture("slow.svg")])
      await settled(form)
      expect(has(form, "progress")).to.be.true
      expect(query<HTMLImageElement>(form, "p", ".picture").src).to.match(/^blob:/)
      expect(form.value.p).to.equal(RED)
      await accessible(form)
      expect(form.reportValidity()).to.be.false
      await settled(form)
      expect(message(form)).to.contain("Please wait")
      query(form, "p", ".cancel").click()
      await done
      await settled(form)
      expect(has(form, "progress, .lfet")).to.be.false
      expect(form.value.p).to.equal(RED)
      expect(query<HTMLImageElement>(form, "p", ".picture").src).to.equal(RED)
    })

    it("reports a failed upload", async () => {
      const form = await create({ uploadUrl }, RED)
      await field(form).addFiles([picture("fail.svg")])
      await settled(form)
      expect(message(form)).to.contain("fail.svg: the file could not be uploaded")
      expect(form.value.p).to.equal(RED)
      expect(form.checkValidity()).to.be.true
    })

    it("drops the upload if the form gets another value or is removed, and for another picture", async () => {
      const form = await create({ uploadUrl })
      const first = field(form).addFiles([picture("slow.svg")])
      await field(form).addFiles([picture("b.svg")])
      await first
      expect(form.value.p).to.match(/b\.svg$/)
      const second = field(form).addFiles([picture("slow.svg")])
      form.value = { p: RED }
      await second
      expect(form.value.p).to.equal(RED)
      const third = field(form).addFiles([picture("slow.svg")])
      form.remove()
      await third
      expect(form.value.p).to.equal(RED)
    })
  })
})
