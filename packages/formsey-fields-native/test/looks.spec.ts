import { expect } from "@open-wc/testing";
import "../index";
import { accessible, createForm, find, finishAnimations, query, record, settled, type, waitUntil } from "./helpers";

const picture = (color: string) => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"><rect width="9" height="9" fill="${color}"/></svg>`)

describe("fixed texts, descriptions and warnings", () => {
  it("fixed texts are not part of the value", async () => {
    const form = await createForm([{ type: "string", name: "s", label: "Address", prefix: "https://example.com/", required: true, helpText: "Short is better" }, { type: "number", name: "n", label: "Weight", suffix: "kg" }], { s: "shop" })
    const input = query(form, "s", "input")
    expect(input.value).to.equal("shop")
    const described = input.getAttribute("aria-describedby")!.split(" ").map(id => find(form, "s").querySelector("#" + id)!.textContent!.trim())
    expect(described).to.deep.equal(["https://example.com/", "Short is better"])
    type(input, "store")
    type(query(form, "n", "input"), "12")
    expect(form.value).to.deep.equal({ s: "store", n: 12 })
    query(form, "n", ".suffix").click()
    expect(find(form, "n").contains((input.getRootNode() as ShadowRoot).activeElement)).to.be.true
    await accessible(form)
    type(input, "")
    form.validate(true)
    await settled(form)
    expect(find(form, "s").querySelector(".lfi")).to.exist
  })

  it("range has no place for fixed texts", async () => {
    const form = await createForm([{ type: "range", name: "r", label: "Volume", suffix: "%" }], { r: 5 })
    expect(find(form, "r").querySelector(".ib")).to.be.null
  })

  it("image shows the value", async () => {
    const form = await createForm([{ type: "image", name: "i", url: picture("red"), alt: "Background" }, { type: "image", name: "none", alt: "Nothing" }])
    expect(query<HTMLImageElement>(form, "i", "img").src).to.equal(picture("red"))
    expect(query<HTMLImageElement>(form, "none", "img").src).to.contain("stroke-linejoin")
    form.value = { i: picture("blue") }
    await settled(form)
    expect(query<HTMLImageElement>(form, "i", "img").src).to.equal(picture("blue"))
    expect(form.value).to.deep.equal({ i: picture("blue") })
  })

  it("image fills an area", async () => {
    const form = await createForm([{ type: "image", name: "i", url: picture("red"), alt: "Background", width: "100%", height: "20px" }])
    const image = query<HTMLImageElement>(form, "i", "img")
    await image.decode()
    expect(image.getBoundingClientRect().height).to.equal(20)
    expect(image.getBoundingClientRect().width).to.be.greaterThan(100)
    expect(getComputedStyle(image).objectFit).to.equal("cover")
  })

  it("images are in a single row if there is a column for each", async () => {
    const images = Array.from({ length: 19 }, (_, i) => ({ src: picture("red"), value: "" + (i + 1) }))
    const form = await createForm([{ type: "images", name: "i", images, columnWidth: 26, maxColumns: 19 }])
    form.style.cssText = "display:block;width:510px"
    await Promise.all([...find(form, "i").querySelectorAll("img")].map(image => image.decode()))
    await waitUntil(() => query(form, "i", ".ifi").style.columnCount == "19", "columns for this width")
    expect(new Set([...find(form, "i").querySelectorAll(".ic")].map(image => image.getBoundingClientRect().top)).size).to.equal(1)
  })

  it("the help text of a checkbox without a label is below", async () => {
    const form = await createForm([{ type: "checkbox", name: "c", controlLabel: "Send", helpText: "To everybody" }, { type: "checkbox", name: "l", label: "Send", helpText: "To everybody" }])
    form.style.setProperty("--formsey-help-text-order", "-1")
    const isBelow = (name: string) => query(form, name, ".lfht").getBoundingClientRect().top > query(form, name, ".cm").getBoundingClientRect().top
    expect(isBelow("c")).to.be.true
    expect(isBelow("l")).to.be.false
  })

  it("buttons with a text have their own padding", async () => {
    const form = await createForm([{ type: "button", name: "t", text: "Send" }, { type: "button", name: "i", icon: "Plus" }])
    form.style.setProperty("--formsey-button-padding", "2px 13px")
    expect(getComputedStyle(query(form, "t", "button")).paddingLeft).to.equal("13px")
    expect(getComputedStyle(query(form, "i", "button")).paddingLeft).to.equal("8px")
  })

  it("options have descriptions and icons", async () => {
    const options = [{ label: "Upload", value: "upload", description: "Stores the document", icon: "Plus" }, { label: "Print", value: "print" }]
    const form = await createForm([{ type: "checkboxes", name: "c", label: "Actions", options }, { type: "multipleChoice", name: "m", label: "Action", options }], { c: [], m: "print" })
    for (const name of ["c", "m"]) {
      const input = query(form, name, "input")
      expect(find(form, name).querySelectorAll(".oi").length).to.equal(1)
      expect(find(form, name).querySelector("#" + input.getAttribute("aria-describedby"))!.textContent!.trim()).to.equal("Stores the document")
    }
    query(form, "m", ".od").click()
    query(form, "c", ".oi").click()
    expect(form.value).to.deep.equal({ c: ["upload"], m: "upload" })
    await accessible(form)
  })

  it("buttons and texts warn", async () => {
    const form = await createForm([{ type: "label", name: "l", default: "This cannot be undone", theme: "danger" }, { type: "label", name: "w", default: "Careful", theme: "warning" }, { type: "label", name: "s", default: "Done", theme: "success" },
      { type: "button", name: "b", text: "Delete", theme: "danger" }, { type: "button", name: "v", text: "Request", theme: "warning" }])
    expect(["l", "w", "s"].map(name => query(form, name, ".l").className.trim().split(/\s+/))).to.deep.equal([["l", "w", "danger"], ["l", "w", "warning"], ["l", "w", "success"]])
    const clicks = record(form, "click")
    query(form, "b", "button.danger").click()
    query(form, "v", "button.warning").click()
    expect(clicks.map(click => click.name)).to.deep.equal(["b", "v"])
    await accessible(form)
  })

  it("buttons and links show that something has worked", async () => {
    const form = await createForm([{ type: "button", name: "b", text: "Sent", theme: "success" }, { type: "link", name: "a", text: "Sent", theme: "success" }, { type: "button", name: "c", text: "Send", theme: "success", confirm: true }])
    const { color, backgroundColor } = getComputedStyle(query(form, "b", "button"))
    expect([color, backgroundColor]).to.deep.equal(["rgb(255, 255, 255)", "rgb(21, 128, 61)"])
    expect(getComputedStyle(query(form, "a", "button")).color).to.equal("rgb(21, 128, 61)")
    expect(getComputedStyle(query(form, "c", "button")).backgroundColor, "with a question").to.equal(backgroundColor)
    await accessible(form)
    form.style.setProperty("--formsey-success-color", "#006600")
    finishAnimations(form)
    expect(getComputedStyle(query(form, "b", "button")).backgroundColor).to.equal("rgb(0, 102, 0)")
  })

  it("a table offers records that can be selected and renamed", async () => {
    const form = await createForm([{ type: "table", name: "t", addRows: false, sortable: false, selectable: true, multiselect: true, fields: [{ type: "string", name: "name", label: "Attachments", required: true }] }],
      { t: { data: [{ id: "a", name: "Invoice.pdf" }, { id: "b", name: "Terms.pdf" }] } })
    const table = find(form, "t")
    const names = table.querySelectorAll<HTMLInputElement>("formsey-string input")
    expect(names.length).to.equal(2)
    type(names[1], "Conditions.pdf")
    await settled(form)
    table.querySelector<HTMLElement>("[aria-label='Select row 2']")!.click()
    await settled(form)
    expect(form.value.t.data[1]).to.deep.equal({ id: "b", name: "Conditions.pdf" })
    expect(form.value.t.selections).to.deep.equal(["b"])
  })

  describe("settings for buttons, dialogs, menus and tables", () => {
    const FIELDS = [
      { type: "button", name: "b", text: "Plain" }, { type: "button", name: "p", text: "Main", theme: "primary" },
      { type: "table", name: "t", addRows: false, sortable: false, fields: [{ type: "string", name: "name", label: "Name" }] },
      { type: "dialogSection", name: "d", header: "Details", trigger: { type: "button", text: "Open" }, fields: [{ type: "string", name: "a", label: "A" }] }
    ]
    const create = async (settings = {}) => {
      const form = await createForm(FIELDS, { t: { data: [{ name: "One" }] } }, "native", settings)
      query(form, "d", "button").click()
      await waitUntil(() => find(form, "d").querySelector("dialog[open] .dialog>header"))
      finishAnimations(form)
      const style = (path: string, selector: string) => getComputedStyle(query(form, path, selector))
      return { plain: style("b", "button"), main: style("p", "button"), title: style("d", ".dialog>header"), box: style("d", ".dialog"), table: style("t", ".results") }
    }

    it("change the look", async () => {
      const { plain, main, title, box, table } = await create({
        colors: { light: { "--formsey-button-background": "rgb(1, 2, 3)", "--formsey-button-border": "transparent", "--formsey-primary-background": "rgb(4, 5, 6)", "--formsey-dialog-title-background": "rgb(7, 8, 9)", "--formsey-popup-border": "rgb(9, 9, 9)" }, dark: {} },
        spacing: { "--formsey-button-radius": "14px", "--formsey-primary-transform": "none", "--formsey-dialog-title-padding": "3px", "--formsey-popup-radius": "9px", "--formsey-table-bleed": "5px" }
      })
      expect([plain.backgroundColor, plain.borderTopColor, plain.borderTopLeftRadius]).to.deep.equal(["rgb(1, 2, 3)", "rgba(0, 0, 0, 0)", "14px"])
      expect([main.backgroundColor, main.textTransform]).to.deep.equal(["rgb(4, 5, 6)", "none"])
      expect([title.backgroundColor, title.paddingLeft]).to.deep.equal(["rgb(7, 8, 9)", "3px"])
      expect([box.borderTopColor, box.borderTopLeftRadius]).to.deep.equal(["rgb(9, 9, 9)", "9px"])
      expect(table.marginLeft).to.equal("-5px")
    })

    it("change rows and entries that can be selected", async () => {
      const items = [{ id: "a", label: "A" }, { id: "b", label: "B" }]
      const fields = [{ type: "table", name: "t", mode: "readonly", selectable: true, items, fields: [{ type: "label", name: "label" }] }, { type: "tree", name: "n", items }]
      const look = async (spacing: object) => {
        const form = await createForm(fields, { t: { selections: ["a"] }, n: "a" }, "native", { spacing })
        const style = (path: string, selector: string) => getComputedStyle(query(form, path, selector))
        await waitUntil(() => find(form, "t").querySelector(".row.selected") && find(form, "n").querySelector(".node.selected"))
        return { table: style("t", ".results"), row: style("t", ".row.selected"), nodes: style("n", ".nodes"), node: style("n", ".node.selected") }
      }
      const plain = await look({})
      expect(plain.row.boxShadow).to.contain("inset")
      expect([plain.nodes.paddingTop, plain.node.borderTopLeftRadius]).to.deep.equal(["0px", "0px"])
      const { table, row, nodes, node } = await look({ "--formsey-table-bleed": "5px", "--formsey-table-selected-shadow": "none", "--formsey-table-row-radius": "6px", "--formsey-tree-padding": "4px", "--formsey-tree-node-radius": "7px", "--formsey-selected-background": "rgb(1, 2, 3)", "--formsey-selected-color": "rgb(4, 5, 6)" })
      expect([table.marginLeft, row.boxShadow, row.borderTopLeftRadius]).to.deep.equal(["0px", "none", "6px"])
      expect([nodes.paddingTop, node.borderTopLeftRadius]).to.deep.equal(["4px", "7px"])
      expect([row.color, node.color]).to.deep.equal(["rgb(4, 5, 6)", "rgb(4, 5, 6)"])
      await waitUntil(() => [row, node].every(({ backgroundColor }) => backgroundColor == "rgb(1, 2, 3)"))
    })

    it("change scrollbars, which are always visible", async () => {
      const items = Array.from({ length: 50 }, (_, i) => ({ id: String(i), label: "Entry " + i }))
      const bar = async (spacing: object, part = "-thumb") => {
        const form = await createForm([{ type: "tree", name: "n", items, height: "100px" }], {}, "native", { colors: { light: { "--formsey-surface": "#fff" }, dark: {} }, spacing })
        return getComputedStyle(query(form, "n", ".tree"), "::-webkit-scrollbar" + part)
      }
      expect((await bar({})).backgroundColor).not.to.equal("rgb(255, 255, 255)")
      expect((await bar({ "--formsey-scrollbar-color": "rgb(1, 2, 3)" })).backgroundColor).to.equal("rgb(1, 2, 3)")
      expect((await bar({ "--formsey-scrollbar-size": "9px" }, "")).width).to.equal("9px")
    })

    it("are not needed", async () => {
      const { plain, main, title, box, table } = await create({ colors: { light: { "--formsey-accent-color": "rgb(1, 2, 3)" }, dark: {} }, spacing: { "--formsey-border-radius": "7px", "--formsey-space-wide": "11px" } })
      expect([plain.borderTopLeftRadius, box.borderTopLeftRadius]).to.deep.equal(["7px", "7px"])
      expect([main.backgroundColor, title.backgroundColor]).to.deep.equal(["rgb(1, 2, 3)", "rgb(1, 2, 3)"])
      expect([main.textTransform, title.paddingLeft, table.marginLeft]).to.deep.equal(["uppercase", "11px", "0px"])
    })
  })
})
