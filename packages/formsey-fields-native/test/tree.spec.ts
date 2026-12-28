import { DataPage, DataQuery, FormDefinition, registerDataSource } from "@formsey/core";
import { expect } from "@open-wc/testing";
import "../index";
import type { TreeField } from "../index";
import { accessible, createForm, find, press, query, record, settled, waitUntil } from "./helpers";

const ITEMS = [
  { id: "drive", label: "My Drive", icon: "Copy", color: "red", hasChildren: true },
  { id: "shared", label: "Shared", selectable: false, children: [{ id: "sales", label: "Sales", badge: "2" }, { id: "drive", label: "Shortcut" }] },
  { id: "trash", label: "Trash" }
]
const TREE = { type: "tree", name: "x", label: "Folder", items: ITEMS, source: "folders", height: "200px", pageLength: 20 }
let queries: DataQuery[] = []

/** Every folder has 45 folders, "empty" ones have none. */
async function folders(query: DataQuery): Promise<DataPage> {
  queries.push(query)
  const id = query.parent?.id ?? "root"
  const count = id == "drive-1" ? 0 : 45, start = Number(query.cursor || 0), end = Math.min(count, start + query.length)
  return { items: Array.from({ length: end - start }, (_, i) => ({ id: `${id}-${start + i}`, label: `${id} ${start + i}`, hasChildren: start + i < 2 })), cursor: end < count ? String(end) : undefined }
}

const nodes = (tree: TreeField) => [...tree.querySelectorAll<HTMLElement>(".node:not(.pending)")]
const labels = (tree: TreeField) => nodes(tree).map(node => node.querySelector(".text")!.textContent)
const node = (tree: TreeField, label: string) => nodes(tree).find(node => node.querySelector(".text")!.textContent == label)!
const toggle = (tree: TreeField, label: string) => node(tree, label).querySelector<HTMLElement>(".toggle")!.click()

describe("tree", () => {
  beforeEach(() => {
    queries = []
    registerDataSource("folders", folders)
  })

  it("loads the children when a node is opened and more of them while scrolling", async () => {
    const form = await createForm([TREE])
    const tree = find<TreeField>(form, "x")
    expect(labels(tree)).to.deep.equal(["My Drive", "Shared", "Trash"])
    expect(queries, "nothing is needed yet").to.be.empty
    await accessible(form)
    toggle(tree, "My Drive")
    await settled(form)
    await accessible(form)
    expect(nodes(tree).length).to.equal(23)
    expect(queries.map(query => query.parent.id)).to.deep.equal(["drive"])
    expect(form.value?.x, "opening does not select").to.be.undefined
    const box = tree.querySelector(".tree")!
    for (const count of [43, 48]) {
      node(tree, "Trash").scrollIntoView()
      await waitUntil(() => nodes(tree).length == count, count + " nodes")
    }
    expect(tree.querySelector(".pending"), "everything has been loaded").to.be.null
    expect(node(tree, "drive 44").getAttribute("aria-posinset")).to.equal("45")
    toggle(tree, "My Drive")
    await settled(form)
    expect(labels(tree).length).to.equal(3)
    toggle(tree, "My Drive")
    await settled(form)
    expect(nodes(tree).length, "is not loaded again").to.equal(48)
    expect(queries.length).to.equal(3)
    expect(box.scrollHeight).to.be.greaterThan(200)
  })

  it("asks the source for the first level if there are no items", async () => {
    const form = await createForm([{ ...TREE, items: undefined, preselect: true }])
    const tree = find<TreeField>(form, "x")
    expect(queries[0].parent).to.be.undefined
    expect(form.value).to.deep.equal({ x: "root-0" })
    expect(tree.selectedItem?.label).to.equal("root 0")
  })

  it("selects one place of an item that appears twice", async () => {
    const form = await createForm([{ ...TREE, required: true }])
    const tree = find<TreeField>(form, "x")
    expect(form.reportValidity()).to.be.false
    node(tree, "Shared").click()
    await settled(form)
    expect(form.value?.x, "only groups others").to.be.undefined
    expect(labels(tree)).to.deep.equal(["My Drive", "Shared", "Sales", "Shortcut", "Trash"])
    node(tree, "Shortcut").click()
    await settled(form)
    expect(form.value).to.deep.equal({ x: "drive" })
    expect(form.reportValidity()).to.be.true
    expect(tree.selectedItem?.label).to.equal("Shortcut")
    expect(nodes(tree).filter(node => node.getAttribute("aria-selected") == "true").length).to.equal(1)
    form.setValue("x", "sales")
    await settled(form)
    expect(tree.selectedItem?.label).to.equal("Sales")
  })

  it("works with the keyboard", async () => {
    const form = await createForm([TREE])
    const tree = find<TreeField>(form, "x")
    const changes = record(form, "change")
    const active = () => (<any>form.querySelector("formsey-styled-form")!.shadowRoot!.activeElement)?.querySelector(".text").textContent
    const key = async (name: string) => { press(form.querySelector("formsey-styled-form")!.shadowRoot!.activeElement!, name); await settled(form) }
    tree.focusField()
    expect(active()).to.equal("My Drive")
    await key("ArrowRight")
    expect(node(tree, "My Drive").getAttribute("aria-expanded")).to.equal("true")
    await key("ArrowRight")
    expect(active()).to.equal("drive 0")
    await key("ArrowDown")
    expect(form.value).to.deep.equal({ x: "drive-1" })
    await key("ArrowRight")
    expect(node(tree, "drive 1").hasAttribute("aria-expanded"), "has no folders").to.be.false
    await key("ArrowLeft")
    expect(active()).to.equal("My Drive")
    await key("ArrowLeft")
    expect(labels(tree).length).to.equal(3)
    await key("t")
    expect(active()).to.equal("Trash")
    await key("Home")
    expect(active()).to.equal("My Drive")
    expect(nodes(tree).filter(node => node.tabIndex == 0).length, "one tab stop").to.equal(1)
    expect(changes.map(change => change.value.x)).to.deep.equal(["drive-0", "drive-1", "drive", "trash", "drive"])
  })

  it("tells about errors and tries again", async () => {
    let fail = true
    registerDataSource("folders", async query => {
      if (fail) {
        throw new Error("Expected by the test")
      }
      return folders(query)
    })
    const form = await createForm([TREE])
    const tree = find<TreeField>(form, "x")
    toggle(tree, "My Drive")
    await settled(form)
    await accessible(form)
    expect(labels(tree)[1]).to.contain("could not be loaded")
    fail = false
    tree.querySelector<HTMLElement>(".failed")!.click()
    await settled(form)
    expect(nodes(tree).length).to.equal(23)
    fail = true
    const empty = await createForm([{ ...TREE, items: undefined }])
    await accessible(empty)
    fail = false
    query(empty, "x", ".failure button").click()
    await settled(empty)
    expect(nodes(find(empty, "x")).length).to.equal(20)
  })

  it("keeps open nodes if the definition changes and starts over with other parameters", async () => {
    const definition = (parameters: any, items: any[] = ITEMS) => ({ type: "form", fields: [{ ...TREE, items, parameters } as any] }) as FormDefinition
    const form = await createForm(definition({ a: 1 }).fields, { x: "trash" })
    const tree = find<TreeField>(form, "x")
    toggle(tree, "My Drive")
    await settled(form)
    form.definition = definition({ a: 1 }, [{ id: "new", label: "New" }, ...ITEMS])
    await settled(form)
    expect(nodes(tree).length).to.equal(24)
    expect(form.value).to.deep.equal({ x: "trash" })
    form.definition = definition({ a: 2 })
    await settled(form)
    expect(labels(tree)).to.deep.equal(["My Drive", "Shared", "Trash"])
    expect(form.value.x).to.be.undefined
  })

  it("loads the children of a node again", async () => {
    const form = await createForm([TREE])
    const tree = find<TreeField>(form, "x")
    toggle(tree, "My Drive")
    await settled(form)
    tree.reload("drive")
    await settled(form)
    expect(queries.length).to.equal(2)
    expect(nodes(tree).length).to.equal(23)
    expect(node(tree, "My Drive").getAttribute("aria-expanded")).to.equal("true")
  })

  it("closes the others of the same level with singleOpen", async () => {
    const items = ["a", "b", "c"].map(id => ({ id, label: id, children: [1, 2].map(i => ({ id: `${id}${i}`, label: `${id}${i}`, children: [{ id: `${id}${i}x`, label: `${id}${i}x` }] })) }))
    const form = await createForm([{ ...TREE, items, source: undefined, height: "80px", singleOpen: true, selectOnFocus: false }])
    const tree = find<TreeField>(form, "x"), box = tree.querySelector(".tree")!
    const active = () => form.querySelector("formsey-styled-form")!.shadowRoot!.activeElement!
    toggle(tree, "a")
    await settled(form)
    toggle(tree, "a1")
    await settled(form)
    expect(labels(tree), "the item above stays open").to.deep.equal(["a", "a1", "a1x", "a2", "b", "c"])
    toggle(tree, "a2")
    await settled(form)
    expect(labels(tree)).to.deep.equal(["a", "a1", "a2", "a2x", "b", "c"])
    node(tree, "c").scrollIntoView()
    node(tree, "c").focus()
    press(active(), "ArrowRight")
    await settled(form)
    expect(labels(tree)).to.deep.equal(["a", "b", "c", "c1", "c2"])
    expect(active(), "keeps the focus").to.equal(node(tree, "c"))
    const line = node(tree, "c").getBoundingClientRect(), frame = box.getBoundingClientRect()
    expect(line.top >= frame.top - 1 && line.bottom <= frame.bottom + 1, "can be seen").to.be.true
    await accessible(form)
    toggle(tree, "c")
    await settled(form)
    expect(labels(tree), "nothing else opens").to.deep.equal(["a", "b", "c"])
  })

  it("only moves the focus with the arrow keys and tells what has been chosen", async () => {
    const form = await createForm([{ ...TREE, selectOnFocus: false }], { x: "trash" })
    const tree = find<TreeField>(form, "x")
    const changes = record(form, "change"), clicks = record(form, "click")
    const active = () => form.querySelector("formsey-styled-form")!.shadowRoot!.activeElement!
    const key = async (name: string) => { press(active(), name); await settled(form) }
    tree.focusField()
    for (const name of ["Home", "ArrowRight", "ArrowRight", "ArrowDown"]) {
      await key(name)
    }
    expect(active()).to.equal(node(tree, "drive 1"))
    expect(form.value).to.deep.equal({ x: "trash" })
    expect(node(tree, "Trash").getAttribute("aria-selected")).to.equal("true")
    await key("Enter")
    expect(form.value).to.deep.equal({ x: "drive-1" })
    await key("Enter")
    expect(changes.length, "is selected already").to.equal(1)
    toggle(tree, "My Drive")
    node(tree, "Shared").click()
    await settled(form)
    expect(clicks.map(click => [click.name, click.value.id])).to.deep.equal([["x.accept", "drive-1"], ["x.accept", "drive-1"]])
    node(tree, "Trash").click()
    expect(clicks[2].value.id).to.equal("trash")
  })

  it("keeps the focus after another try", async () => {
    let fail = true
    registerDataSource("folders", async query => {
      if (fail) {
        throw new Error("offline")
      }
      return folders(query)
    })
    const form = await createForm([{ ...TREE, items: ITEMS.slice(0, 1) }])
    const tree = find<TreeField>(form, "x"), box = tree.querySelector(".tree")!
    const active = () => form.querySelector("formsey-styled-form")!.shadowRoot!.activeElement
    toggle(tree, "My Drive")
    await waitUntil(() => !!tree.querySelector(".failed"), "error")
    node(tree, "My Drive").focus()
    press(active()!, "ArrowDown")
    expect(active() === tree.querySelector(".failed"), "the error has the focus").to.be.true
    fail = false
    press(active()!, "Enter")
    await waitUntil(() => nodes(tree).length == 21, "first page")
    expect(active() === node(tree, "My Drive"), "the parent has the focus").to.be.true
    fail = true
    box.scrollTop = box.scrollHeight
    await waitUntil(() => !!tree.querySelector(".failed"), "error of the second page")
    tree.querySelector<HTMLElement>(".failed")!.focus()
    fail = false
    press(active()!, " ")
    await waitUntil(() => nodes(tree).length > 21, "second page")
    expect(active() === node(tree, "drive 19"), "the last item before has the focus").to.be.true
  })

  it("goes on after the children that are given", async () => {
    const children = Array.from({ length: 20 }, (_, i) => ({ id: "drive-" + i, label: "drive " + i }))
    const items = [{ id: "drive", label: "My Drive", open: true, children, more: true, cursor: "20" }, { id: "trash", label: "Trash" }]
    const form = await createForm([{ ...TREE, items }], { x: "drive-19" })
    const tree = find<TreeField>(form, "x")
    expect(tree.selectedItem?.label).to.equal("drive 19")
    for (const count of [42, 47]) {
      node(tree, "Trash").scrollIntoView()
      await waitUntil(() => nodes(tree).length == count, count + " nodes")
    }
    expect(queries.map(({ start, cursor, parent }) => [start, cursor, parent.id])).to.deep.equal([[20, "20", "drive"], [40, "40", "drive"]])
    expect(tree.querySelector(".pending"), "everything has been loaded").to.be.null
  })

  it("moves the focus to the parent if the focused node is hidden", async () => {
    const form = await createForm([{ type: "tree", name: "x", label: "X", items: [{ id: "a", label: "A", open: true, children: [{ id: "b", label: "B" }] }] }])
    const tree = find<TreeField>(form, "x")
    node(tree, "B").click()
    await settled(form)
    expect(form.value).to.deep.equal({ x: "b" })
    toggle(tree, "A")
    await settled(form)
    expect(form.querySelector("formsey-styled-form")!.shadowRoot!.activeElement).to.equal(node(tree, "A"))
    expect(form.value, "stays selected").to.deep.equal({ x: "b" })
  })
})
