import type { FieldClickEvent, Form } from "@formsey/core";
import { InvalidError, InvalidErrors, registerDataSource } from "@formsey/core";
import { aTimeout, expect } from "@open-wc/testing";
import "@formsey/fields-native";
import type { DialogSectionField, PagesField } from "../index";
import { accessible, createForm, find, press, query, record, settled, type } from "./helpers";

/** Work of the application that is finished by the test. */
function work() {
  let resolve!: (value?: unknown) => void, reject!: (reason: unknown) => void
  const promise = new Promise((done, failed) => { resolve = done; reject = failed })
  return { promise, resolve, reject }
}

/** Lets the application work on every click. */
function onClick(form: Form) {
  const clicks: { event: FieldClickEvent, name: string, resolve: (value?: unknown) => void, reject: (reason: unknown) => void }[] = []
  form.addEventListener("click", e => {
    if (e instanceof CustomEvent) {
      const event = e as unknown as FieldClickEvent
      const { promise, resolve, reject } = work()
      clicks.push({ event, name: event.detail.name!, resolve, reject })
      event.waitUntil(promise)
    }
  })
  return clicks
}

const silent = async (action: () => Promise<any>) => {
  const { error } = console, logged: any[] = []
  console.error = (...args) => logged.push(args)
  try {
    await action()
  } finally {
    console.error = error
  }
  return logged
}

describe("button that has to be confirmed with a second click", () => {
  const create = (properties: object = {}) => createForm([{ type: "button", name: "del", text: "Delete", confirm: "click", ...properties }, { type: "string", name: "s", default: "x" }])
  const button = (form: Form) => query<HTMLButtonElement>(form, "del", "button")

  it("needs two clicks and shows that it is waiting for the second one", async () => {
    const form = await create()
    const clicks = record(form, "click")
    const { width } = button(form).getBoundingClientRect()
    button(form).click()
    await settled(form)
    expect(clicks).to.deep.equal([])
    expect(button(form).classList.contains("confirming")).to.be.true
    expect(button(form).title).to.equal("Click again to confirm")
    expect(query(form, "del", "[role=status]").textContent).to.equal("Click again to confirm")
    expect(getComputedStyle(button(form)).animationName).to.equal("formsey-confirm")
    expect(button(form).getBoundingClientRect().width).to.be.closeTo(width, 0.5)
    button(form).click()
    expect(clicks, "a double click").to.deep.equal([])
    await accessible(form)
    await aTimeout(320)
    button(form).click()
    await settled(form)
    expect(clicks.map(({ name }) => name)).to.deep.equal(["del"])
    expect(button(form).classList.contains("confirming")).to.be.false
    button(form).click()
    await aTimeout(320)
    expect(clicks.length, "asks again").to.equal(1)
  })

  it("shows the question in a bubble and keeps its text and size", async () => {
    for (const [confirmationMessage, question] of [["Really?", "Really?"], [undefined, "Are you sure?"]]) {
      const form = await create({ confirmationMessage })
      const size = () => { const { x, y, width, height } = button(form).getBoundingClientRect(); return [x, y, width, height] }
      const before = size(), bubble = () => button(form).parentElement!.querySelector<HTMLElement>(".question")
      expect(bubble()).to.equal(null)
      button(form).click()
      await settled(form)
      expect([bubble()!.textContent, bubble()!.matches(":popover-open"), button(form).textContent!.trim()]).to.deep.equal([question, true, "Delete"])
      expect(size()).to.deep.equal(before)
      await aTimeout(300)
      const box = bubble()!.getBoundingClientRect(), { top, bottom } = button(form).getBoundingClientRect()
      expect(box.bottom < top || box.top > bottom, "does not cover the button").to.equal(true)
      expect([box.left >= 8, box.right <= innerWidth - 8, box.top >= 8]).to.deep.equal([true, true, true])
      press(button(form), "Escape")
      await settled(form)
      expect(bubble()).to.equal(null)
    }
  })

  it("forgets the first click", async () => {
    const form = await create()
    const confirming = () => button(form).classList.contains("confirming")
    const arm = async () => { button(form).focus(); button(form).click(); await settled(form); expect(confirming()).to.be.true }
    await arm()
    query(form, "s", "input").focus()
    await settled(form)
    expect(confirming(), "without the focus").to.be.false
    await arm()
    expect(press(button(form), "Escape").defaultPrevented).to.be.true
    await settled(form)
    expect(confirming(), "after Escape").to.be.false
    await arm()
    form.setField("0.disabled", true)
    await settled(form)
    form.setField("0.disabled", false)
    await settled(form)
    expect(confirming(), "after it was disabled").to.be.false
  })

  it("only submits the form with the second click", async () => {
    const form = await create({ buttonType: "submit" })
    let submitted = 0
    form.addEventListener("submit", e => { e.preventDefault(); submitted++ })
    button(form).click()
    await aTimeout(320)
    expect(submitted).to.equal(0)
    button(form).click()
    await settled(form)
    expect(submitted).to.equal(1)
  })
})

describe("button that waits for the application", () => {
  for (const confirm of [undefined, true]) {
    it(`is busy until the work is done${confirm ? ", after a confirmation" : ""}`, async () => {
      const form = await createForm([{ type: "button", name: "save", text: "Save", confirm }])
      const clicks = onClick(form)
      const start = async () => {
        query(form, "save", "button").click()
        await settled(form)
        if (confirm) {
          query(form, "save", ".popup button").click()
          await settled(form)
        }
      }
      await start()
      expect(clicks.length).to.equal(1)
      expect(find(form, "save").querySelector(".spinner")).to.exist
      query(form, "save", "button").click()
      await settled(form)
      expect(clicks.length, "not twice").to.equal(1)
      await accessible(form)
      clicks[0].resolve()
      await settled(form)
      expect(find(form, "save").querySelector(".spinner")).not.to.exist
      await start()
      clicks[1].reject("The disk is full")
      await settled(form)
      expect(query(form, "save", ".lfet").textContent).to.equal("The disk is full")
      expect(form.checkValidity(), "no error of the form").to.be.true
      await start()
      expect(find(form, "save").querySelector(".lfet"), "next attempt").not.to.exist
    })
  }

  for (const horizontal of ["left", "center", "right", undefined]) {
    it(`keeps its size above a longer error, ${horizontal || "as wide as the form"}`, async () => {
      const buttons = [{ type: "button", name: "cancel", text: "Cancel" }, { type: "button", name: "save", text: "Save" }]
      const form = await createForm(horizontal ? [{ type: "form", layout: { xs: { formatter: "flex", direction: "horizontal", horizontal, vertical: "top" } }, fields: buttons }] : buttons)
      form.style.cssText = "display:block;width:600px"
      await settled(form)
      const clicks = onClick(form), box = () => query(form, "save", "button").getBoundingClientRect(), { width, right } = box()
      for (let i = 0; i < 2; i++) {
        query(form, "save", "button").click()
        await settled(form)
        clicks[i].reject("The disk is full, please delete something")
        await settled(form)
        const message = query(form, "save", ".lfet>div").getBoundingClientRect()
        expect(box().width).to.be.closeTo(width, 1)
        horizontal ? expect(message.width).to.be.greaterThan(width) : expect(width).to.be.greaterThan(500)
        const field = find(form, "save").getBoundingClientRect()
        if (horizontal == "right") expect(box().right).to.be.closeTo(right, 1)
        else if (horizontal == "center") expect(box().left - field.left).to.be.closeTo(field.right - box().right, 1)
        else expect(box().left).to.be.closeTo(field.left, 1)
      }
    })
  }

  for (const type of ["button", "link"]) {
    it(`${type}: the application can say that it is busy, also in a table, and the focus stays`, async () => {
      const definition = (busy: boolean) => ({ type: "form", fields: [{ type, name: "save", text: "Save", busy },
        { type: "table", name: "t", mode: "readonly", rowActions: [{ type: "button", name: "test", text: "Test" }], fields: [{ type: "label", name: "name" }], items: [{ id: "a", name: "Ada", rowActions: busy ? { test: { busy } } : undefined }] }] })
      const form = await createForm(definition(false).fields)
      const clicks = onClick(form)
      const buttons = () => [query<HTMLButtonElement>(form, "save", "button"), query<HTMLButtonElement>(form, "t", ".actions button")]
      for (const i of [0, 1]) {
        const button = buttons()[i], count = clicks.length
        button.focus()
        for (const busy of [true, false]) {
          form.definition = definition(busy) as any
          await settled(form)
          expect(buttons()[i], "the same element").to.equal(button)
          expect((button.getRootNode() as ShadowRoot).activeElement).to.equal(button)
          expect([button.disabled, button.getAttribute("aria-busy"), button.getAttribute("aria-disabled")]).to.deep.equal(busy ? [false, "true", "true"] : [false, null, null])
          expect(!!button.querySelector(".spinner")).to.equal(busy)
          await accessible(form)
          button.click()
          await settled(form)
          expect(clicks.length - count).to.equal(busy ? 0 : 1)
        }
        clicks.at(-1)!.resolve()
        await settled(form)
      }
    })
  }

  it("does not show technical errors", async () => {
    const form = await createForm([{ type: "button", name: "save", text: "Save" }])
    const clicks = onClick(form)
    query(form, "save", "button").click()
    await settled(form)
    const logged = await silent(async () => { clicks[0].reject(new Error("NullPointerException")); await settled(form) })
    expect(logged.length).to.equal(1)
    expect(query(form, "save", ".lfet").textContent).to.equal("Something went wrong. Please try again")
  })

  it("only accepts work from the listener itself", async () => {
    const form = await createForm([{ type: "button", name: "save", text: "Save" }])
    const clicks = onClick(form)
    query(form, "save", "button").click()
    expect(() => clicks[0].event.waitUntil(Promise.resolve())).to.throw("waitUntil")
  })
})

describe("dialog that waits for the application", () => {
  const dialog = (properties: object = {}) => ({
    type: "dialogSection", name: "account", header: "Account", trigger: { type: "button", text: "Open" },
    fields: [{ type: "string", name: "address", label: "Address", required: true }, { type: "string", name: "note", label: "Note" }],
    actions: [{ name: "test", text: "Test", closes: false }, { name: "cancel", text: "Cancel" }, { name: "ok", text: "OK", theme: "primary" }], ...properties
  })
  const open = async (properties?: object, value: any = { account: { address: "a@b.c" } }) => {
    const form = await createForm([dialog(properties)], value)
    const clicks = onClick(form)
    const field = find<DialogSectionField>(form, "account")
    query(form, "account", "button").click()
    await settled(form)
    const button = (name: string) => query<HTMLButtonElement>(form, "account", `footer>formsey-button:nth-child(${["test", "cancel", "ok"].indexOf(name) + 1}) button`)
    const press = async (name: string) => { button(name).click(); await settled(form) }
    return { form, field, clicks, button, press }
  }

  it("stays open until the work is done", async () => {
    const { form, field, clicks, button, press } = await open()
    await press("ok")
    expect(clicks.map(({ name }) => name)).to.deep.equal(["account.ok"])
    expect(field.visible).to.be.true
    expect(query(form, "account", ".form").inert).to.be.true
    expect(button("ok").querySelector(".spinner")).to.exist
    expect([button("test").disabled, button("cancel").disabled, button("ok").disabled]).to.deep.equal([true, false, false])
    await accessible(form)
    await press("ok")
    expect(clicks.length).to.equal(1)
    clicks[0].resolve()
    await settled(form)
    expect(field.visible).to.be.false
    expect(form.value).to.deep.equal({ account: { address: "a@b.c" } })
  })

  it("closes at once if there is nothing to wait for", async () => {
    const form = await createForm([dialog()], { account: { address: "a@b.c" } })
    query(form, "account", "button").click()
    await settled(form)
    query(form, "account", "footer>formsey-button:last-child button").click()
    expect(find<DialogSectionField>(form, "account").visible).to.be.false
  })

  it("keeps the entries and shows why it has failed", async () => {
    const { form, field, clicks, press } = await open()
    await press("ok")
    clicks[0].reject(new InvalidError("The server is being maintained"))
    await settled(form)
    expect(field.visible).to.be.true
    expect(query(form, "account", ".failure").textContent).to.equal("The server is being maintained")
    expect(query(form, "account", ".form").inert).to.be.false
    expect(query(form, "account.address", "input").value).to.equal("a@b.c")
    await accessible(form)
    await press("ok")
    expect(clicks.length, "next attempt").to.equal(2)
    expect(field.querySelector(".failure")).not.to.exist
  })

  it("shows errors at the fields and lets the user try the same again", async () => {
    const { form, field, clicks, press } = await open()
    await press("ok")
    clicks[0].reject(new InvalidErrors([["account.address", new InvalidError("Already used")], ["other", new InvalidError("Too many accounts")]]))
    await settled(form)
    expect(query(form, "account.address", ".lfet").textContent).to.equal("Already used")
    expect(query(form, "account", ".failure").textContent).to.equal("Too many accounts")
    expect((field.getRootNode() as ShadowRoot).activeElement === query(form, "account.address", "input"), "focus").to.be.true
    await press("ok")
    expect(clicks.length).to.equal(2)
    clicks[1].resolve()
    await settled(form)
    expect(field.visible).to.be.false
    expect(form.checkValidity()).to.be.true
  })

  it("can be cancelled while waiting", async () => {
    const { form, field, clicks, press } = await open()
    type(query(form, "account.address", "input"), "x@y.z")
    await press("ok")
    expect(clicks[0].event.signal.aborted).to.be.false
    await press("cancel")
    expect(clicks[0].event.signal.aborted).to.be.true
    expect(field.visible).to.be.false
    expect(form.value.account.address).to.equal("a@b.c")
    query(form, "account", "button").click()
    await settled(form)
    clicks[0].reject("Too late")
    await settled(form)
    expect(field.visible).to.be.true
    expect(field.querySelector(".failure")).not.to.exist
  })

  it("can be opened again at once", async () => {
    const { form, field, press } = await open()
    const dialog = query(form, "account", "dialog")
    await press("cancel")
    query(form, "account", "button").click()
    await settled(form)
    dialog.dispatchEvent(new Event("close"))
    expect(field.visible).to.be.true
  })

  it("waits for actions that keep it open", async () => {
    const { form, field, clicks, button, press } = await open()
    await press("test")
    expect(button("ok").disabled).to.be.true
    clicks[0].reject("No connection")
    await settled(form)
    expect(query(form, "account", ".failure").textContent).to.equal("No connection")
    await press("test")
    clicks[1].resolve()
    await settled(form)
    expect(field.visible).to.be.true
    expect(field.querySelector(".failure")).not.to.exist
    expect(button("ok").disabled).to.be.false
  })

  it("treats Enter like a click on the main button and gives the focus back", async () => {
    const { form, field, clicks, button } = await open()
    const input = query(form, "account.note", "input")
    input.focus()
    press(input, "Enter")
    await settled(form)
    expect(button("ok").querySelector(".spinner")).to.exist
    clicks[0].reject("No connection")
    await settled(form)
    expect((field.getRootNode() as ShadowRoot).activeElement === input, "focus").to.be.true
  })
})

describe("pages that wait for the application", () => {
  const create = async () => {
    const form = await createForm([{ type: "pages", name: "x", pages: [{ label: "A", fields: [{ type: "string", name: "a", label: "A" }] }, { label: "B", fields: [{ type: "string", name: "b", label: "B" }] }] }])
    const clicks = onClick(form)
    const pages = find<PagesField>(form, "x")
    const press = async (place: "end>.back" | "end>.forward") => { query(form, "x", `.actions>.${place} button`).click(); await settled(form) }
    return { form, clicks, pages, press }
  }

  it("goes on when the work is done", async () => {
    const { form, clicks, pages, press } = await create()
    await press("end>.forward")
    expect(pages.selectedIndex).to.equal(0)
    clicks[0].reject(new InvalidErrors([["x.a", new InvalidError("Unknown")]]))
    await settled(form)
    expect(pages.selectedIndex).to.equal(0)
    expect(query(form, "x.a", ".lfet").textContent).to.equal("Unknown")
    await press("end>.forward")
    clicks[1].resolve()
    await settled(form)
    expect(pages.selectedIndex).to.equal(1)
    await press("end>.forward")
    clicks[2].reject("Not possible")
    await settled(form)
    expect(clicks[2].name).to.equal("x.done")
    expect(query(form, "x", ".failure").textContent).to.equal("Not possible")
    await accessible(form)
    await press("end>.back")
    expect(pages.selectedIndex).to.equal(0)
    expect(pages.querySelector(".failure")).not.to.exist
  })
})

describe("picker and table that wait for the application", () => {
  it("shows it at the button that has been clicked", async () => {
    registerDataSource("waiting", async () => ({ items: [{ id: "1", name: "One" }] }))
    const form = await createForm([{ type: "table", mode: "readonly", name: "t", source: "waiting", fields: [{ type: "label", name: "name", label: "Name" }], rowActions: [{ type: "button", name: "run", text: "Run" }], actions: [{ type: "button", name: "all", text: "All" }] },
    { type: "picker", name: "p", source: "waiting", fields: [{ type: "label", name: "name" }], actions: [{ type: "button", name: "create", text: "Create" }] }])
    await aTimeout(30)
    const clicks = onClick(form)
    query(form, "t", ".row .actions formsey-button button").click()
    query(form, "t", ".footer formsey-button button").click()
    await settled(form)
    expect(clicks.map(({ name }) => name)).to.deep.equal(["t.run", "t.all"])
    expect(find(form, "t").querySelectorAll("button .spinner").length).to.equal(2)
    clicks.forEach(({ resolve }) => resolve())
    await settled(form)
    expect(find(form, "t").querySelectorAll("button .spinner").length).to.equal(0)
    query(form, "p", ".choose").click()
    await aTimeout(30)
    query(form, "p", "footer>formsey-button button").click()
    await settled(form)
    expect(clicks[2].name).to.equal("p.create")
    expect(query(form, "p", ".dialog .form").inert).to.be.true
    clicks[2].reject("Not allowed")
    await settled(form)
    expect(query(form, "p", ".dialog>.failure").textContent).to.equal("Not allowed")
  })
})
