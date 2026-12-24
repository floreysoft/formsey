import type { DataPage, DataQuery, Form, Option } from "@formsey/core";
import { registerDataSource } from "@formsey/core";
import { aTimeout, expect } from "@open-wc/testing";
import "@formsey/fields-native";
import type { ComboboxField, ListField, SelectField } from "../index";
import { accessible, createForm, find, press, query, record, settled, type, waitUntil } from "./helpers";

const ACCOUNTS: Option[] = [{ label: "Ada", value: "a" }, { label: "Bob", value: "b" }, { label: "Cleo", value: "c" }]

describe("options of a data source", () => {
  let queries: DataQuery[]
  let answer: (query: DataQuery) => Promise<DataPage<Option>> | DataPage<Option>

  beforeEach(() => {
    queries = []
    answer = ({ keys }) => ({ items: keys ? ACCOUNTS.filter(({ value }) => keys.includes(value)) : ACCOUNTS })
    registerDataSource("accounts", async query => { queries.push(query); return answer(query) })
  })

  /** 250 options, 100 at once, searched by the server. */
  const many = ({ keys, search, start, length }: DataQuery) => {
    const all = Array.from({ length: 250 }, (_, i) => ({ label: `Option ${i}`, value: String(i) })).filter(({ label, value }) => keys ? keys.includes(value) : !search || label.includes(search))
    return { items: all.slice(start, start + length), more: start + length < all.length }
  }
  const labels = (form: Form, path: string) => [...find(form, path).querySelectorAll("formsey-option .label")].map(label => label.textContent!.trim())
  const silently = async (action: () => Promise<any>) => {
    const { error } = console
    console.error = () => { }
    try { await action() } finally { console.error = error }
  }
  const active = (form: Form, path: string) => (find(form, path).getRootNode() as ShadowRoot).activeElement

  describe("select", () => {
    const create = (value?: any, properties: object = {}) => createForm([{ type: "select", name: "x", label: "Account", source: "accounts", ...properties }], value)
    const open = async (form: Form) => { query(form, "x", ".trigger").click(); await aTimeout(30) }

    it("only loads them when they are needed, and once", async () => {
      const form = await create()
      expect(queries.length).to.equal(0)
      await open(form)
      expect(labels(form, "x")).to.deep.equal(["Ada", "Bob", "Cleo"])
      expect(active(form, "x")!.textContent!.trim(), "focus").to.equal("Ada")
      await accessible(form)
      find(form, "x").querySelectorAll<HTMLElement>("formsey-option button")[1].click()
      await settled(form)
      expect(form.value).to.deep.equal({ x: "b" })
      expect(query(form, "x", ".trigger").textContent!.trim()).to.equal("Bob")
      await open(form)
      expect(labels(form, "x")).to.deep.equal(["Ada", "Bob", "Cleo"])
      expect(queries.length).to.equal(1)
    })

    it("shows the label of a stored value", async () => {
      let resolve!: () => void
      answer = () => new Promise(done => resolve = () => done({ items: [ACCOUNTS[2]] }))
      const form = await create({ x: "c" })
      expect(queries.map(({ keys }) => keys)).to.deep.equal([["c"]])
      expect(query(form, "x", ".trigger").textContent!.trim()).to.equal("Loading…")
      resolve()
      await settled(form)
      expect(query(form, "x", ".trigger").textContent!.trim()).to.equal("Cleo")
      expect(queries.length).to.equal(1)
    })

    it("shows values the server does not know", async () => {
      const form = await create({ x: "gone" })
      await settled(form)
      expect(query(form, "x", ".trigger").textContent!.trim()).to.equal("gone")
      expect(queries.length).to.equal(1)
    })

    it("shows the progress and an error, and tries it again", async () => {
      let reject!: (error: Error) => void
      answer = () => new Promise((_, failed) => reject = failed)
      const form = await create()
      await open(form)
      expect(query(form, "x", ".popup .state").textContent!.trim()).to.equal("Loading…")
      await accessible(form)
      await silently(async () => { reject(new Error("offline")); await aTimeout(30) })
      expect(query(form, "x", ".popup .failure").textContent).to.contain("could not be loaded")
      await accessible(form)
      answer = () => ({ items: ACCOUNTS })
      query(form, "x", ".failure button").click()
      await aTimeout(30)
      expect(labels(form, "x")).to.deep.equal(["Ada", "Bob", "Cleo"])
      expect(active(form, "x")!.textContent!.trim(), "focus").to.equal("Ada")
    })

    it("loads them again for other parameters and removes the value", async () => {
      const form = await create({ x: "a" }, { parameters: { account: 1 }, options: [{ label: "None", value: "none" }] })
      await open(form)
      expect(labels(form, "x")).to.deep.equal(["None", "Ada", "Bob", "Cleo"])
      press(active(form, "x")!, "Escape")
      await settled(form)
      const changes = record(form, "change")
      form.setField("0.parameters", { account: 1 })
      await settled(form)
      expect(form.value.x, "the same").to.equal("a")
      form.setField("0.parameters", { account: 2 })
      await settled(form)
      expect(form.value.x).to.be.undefined
      expect(changes.length).to.equal(1)
      await open(form)
      expect(queries[queries.length - 1].parameters).to.deep.equal({ account: 2 })
    })

    it("asks again after reload and keeps the value", async () => {
      const form = await create({ x: "a" })
      await open(form)
      answer = () => ({ items: [{ label: "Ada Lovelace", value: "a" }] })
      find<SelectField>(form, "x").reload()
      await aTimeout(30)
      expect(labels(form, "x")).to.deep.equal(["Ada Lovelace"])
      expect(query(form, "x", ".trigger").textContent!.trim()).to.equal("Ada Lovelace")
      expect(form.value.x).to.equal("a")
    })

    it("searches on the server if there are more options", async () => {
      answer = many
      const form = await create()
      await open(form)
      const input = query(form, "x", ".search input")
      expect(active(form, "x") === input, "focus").to.be.true
      type(input, "Option 24")
      await waitUntil(() => labels(form, "x").length == 11, "24 and 240 to 249")
      expect(queries.filter(({ search }) => search).length).to.equal(1)
      find(form, "x").querySelectorAll<HTMLElement>("formsey-option button")[10].click()
      await settled(form)
      expect(form.value.x).to.equal("249")
      expect(query(form, "x", ".trigger").textContent!.trim()).to.equal("Option 249")
    })
  })

  describe("list", () => {
    it("loads more while scrolling", async () => {
      answer = many
      const form = await createForm([{ type: "list", name: "x", label: "Accounts", source: "accounts" }])
      const options = query(form, "x", ".options")
      options.style.maxHeight = "200px"
      await waitUntil(() => labels(form, "x").length >= 100)
      const before = labels(form, "x").length
      options.scrollTop = options.scrollHeight
      await waitUntil(() => labels(form, "x").length > before)
      expect(new Set(labels(form, "x")).size).to.equal(labels(form, "x").length)
    })

    it("searches itself if all options are there", async () => {
      const form = await createForm([{ type: "list", name: "x", label: "Accounts", source: "accounts", searchThreshold: 1, multiselect: true }], { x: ["c"] })
      await aTimeout(30)
      expect(find(form, "x").querySelectorAll("[aria-selected=true]").length).to.equal(1)
      await accessible(form)
      type(query(form, "x", ".search input"), "bo")
      await settled(form)
      expect(labels(form, "x")).to.deep.equal(["Bob"])
      type(query(form, "x", ".search input"), "zz")
      await settled(form)
      expect(query(form, "x", ".empty").textContent).to.equal("No matches")
      expect(queries.length).to.equal(1)
    })

    it("has a text without options and can be loaded again", async () => {
      answer = () => ({ items: [] })
      const form = await createForm([{ type: "list", name: "x", label: "Accounts", source: "accounts" }])
      await aTimeout(30)
      expect(query(form, "x", ".empty").textContent).to.equal("No entries")
      answer = () => ({ items: ACCOUNTS })
      find<ListField>(form, "x").reload()
      await aTimeout(30)
      expect(labels(form, "x").length).to.equal(3)
    })
  })

  describe("combobox", () => {
    const create = (value?: any) => createForm([{ type: "combobox", name: "x", label: "Account", source: "accounts" }, { type: "string", name: "s" }], value)
    const enter = (form: Form, text: string) => {
      const input = query(form, "x", "input")
      input.focus()
      input.value = text
      input.dispatchEvent(new Event("input", { bubbles: true, composed: true }))
      return input
    }

    it("suggests them while typing", async () => {
      const form = await create()
      expect(queries.length).to.equal(0)
      const input = enter(form, "b")
      await aTimeout(30)
      expect(labels(form, "x")).to.deep.equal(["Bob"])
      await accessible(form)
      press(input, "Enter")
      await settled(form)
      expect(form.value.x).to.equal("b")
      expect(input.value).to.equal("Bob")
    })

    it("asks the server for a text if there are more options", async () => {
      answer = many
      const form = await create()
      enter(form, "Option 24")
      await waitUntil(() => labels(form, "x").length == 11, "24 and 240 to 249")
      expect(queries.map(({ search }) => search)).to.deep.equal([undefined, "Option 24"])
    })

    it("shows the label of a stored value and keeps other texts", async () => {
      const form = await create({ x: "c" })
      await settled(form)
      expect(query(form, "x", "input").value).to.equal("Cleo")
      form.value = { x: "Zoe" }
      await settled(form)
      expect(query(form, "x", "input").value).to.equal("Zoe")
    })

    it("finds the value if the user is faster than the server", async () => {
      let resolve!: () => void
      answer = () => new Promise(done => resolve = () => done({ items: ACCOUNTS }))
      const form = await create()
      const input = enter(form, "Bob")
      await settled(form)
      expect(query(form, "x", ".popup .state").textContent!.trim()).to.equal("Loading…")
      await accessible(form)
      input.dispatchEvent(new Event("change", { bubbles: true }))
      query(form, "s", "input").focus()
      expect(form.value.x).to.equal("Bob")
      resolve()
      await aTimeout(30)
      expect(form.value.x).to.equal("b")
      expect(input.value).to.equal("Bob")
    })

    it("opens with the arrow key, also after an error", async () => {
      answer = () => { throw new Error("offline") }
      const form = await create()
      const input = query(form, "x", "input")
      input.focus()
      await silently(async () => { press(input, "ArrowDown"); await aTimeout(30) })
      expect(query(form, "x", ".failure")).to.exist
      press(input, "ArrowDown")
      answer = () => ({ items: ACCOUNTS })
      query(form, "x", ".failure button").click()
      await aTimeout(30)
      press(input, "ArrowDown")
      press(input, "Enter")
      await settled(form)
      expect(form.value.x).to.equal("b")
      find<ComboboxField>(form, "x").reload()
      await settled(form)
      expect(input.value).to.equal("Bob")
    })
  })
})
