import type { Form } from "@formsey/core";
import { drawIcon, getIcon, getIcons, resolveIcon } from "@formsey/core";
import "@formsey/fields-native";
import { expect, fixture, html, waitUntil } from "@open-wc/testing";
import { createForm, find, press, query, record, settled, type } from "../../formsey-fields-native/test/helpers";
import type { IconField } from "../IconField";
import "../IconField";
import { IconLibrary } from "../IconLibrary";

const MAIL = { name: "mail", path: "M3 7l9 6l9 -6" }

const trigger = (form: Form) => query<HTMLButtonElement>(form, "icon", ".trigger")
const popup = (form: Form) => find<IconField>(form, "icon").querySelector<HTMLElement>(".popup")
const grid = (form: Form) => query<HTMLElement>(form, "icon", ".icons")
const search = (form: Form) => query(form, "icon", ".bar input")
const options = (form: Form) => Array.from(grid(form).querySelectorAll<HTMLElement>("[role=option]"))
const names = (form: Form) => options(form).map(option => option.title)
const active = (form: Form) => document.activeElement?.shadowRoot?.activeElement ?? (form.getRootNode() as Document).activeElement

async function openIcons(definition: any = {}, value?: any) {
  const form = await createForm([{ type: "icon", name: "icon", label: "Icon", ...definition }], value)
  trigger(form).click()
  await waitUntil(() => find<IconField>(form, "icon").querySelector(".icons"), "icons", { timeout: 4000 })
  await settled(form)
  return form
}

async function find_(form: Form, text: string) {
  type(search(form), text)
  await settled(form)
}

describe("icon", () => {
  beforeEach(() => localStorage.removeItem("formsey.recentIcons"))

  it("shows the picked icon without loading the library", async () => {
    const load = IconLibrary.load
    let loaded = false
    IconLibrary.load = () => { loaded = true; return load() }
    try {
      const form = await createForm([{ type: "icon", name: "icon", label: "Icon" }], { icon: MAIL })
      expect(trigger(form).textContent).to.contain("Mail")
      expect(trigger(form).querySelector("path")!.getAttribute("d")).to.equal(MAIL.path)
      expect(loaded).to.be.false
      await expect(form).to.be.accessible()
    } finally {
      IconLibrary.load = load
    }
  })

  it("shows the name of a registered icon", async () => {
    const form = await createForm([{ type: "icon", name: "icon" }], { icon: "Full screen" })
    expect(trigger(form).textContent).to.contain("Full screen")
    expect(trigger(form).querySelector("path")).to.exist
    expect(form.value.icon).to.equal("Full screen")
  })

  it("picks an icon and stores its name and drawing", async () => {
    const form = await openIcons()
    await find_(form, "mail")
    const changes = record(form, "change")
    expect(names(form)[0]).to.equal("Mail")
    options(form)[0].click()
    await settled(form)
    expect(form.value.icon.name).to.equal("mail")
    expect(form.value.icon.path).to.match(/^M/)
    expect(Object.keys(form.value.icon)).to.deep.equal(["name", "path"])
    expect(changes).to.have.length(1)
    expect(popup(form)).to.be.null
    expect(trigger(form).textContent).to.contain("Mail")
  })

  it("only renders the visible part of all icons", async () => {
    const form = await openIcons()
    const icons = (await IconLibrary.get()).icons
    expect(icons.length).to.be.greaterThan(5000)
    expect(options(form).length).to.be.lessThan(150)
    expect(options(form)[0].getAttribute("aria-setsize")).to.equal(String(icons.length))
    grid(form).scrollTop = 4000
    await waitUntil(() => +options(form)[0].dataset.index! > 500)
    expect(options(form).length).to.be.lessThan(150)
  })

  it("searches names, tags and translated groups", async () => {
    const library = await IconLibrary.get()
    const found = (text: string) => library.search(text, group => group == "arrows" ? "Pfeile" : "").map(icon => icon.name)
    expect(found("mail")[0]).to.equal("mail")
    expect(found("envelope")).to.include("mail")
    expect(found("mail open")).to.include("mail-opened").and.not.to.include("mail")
    expect(found("arrow left")[0]).to.equal("arrow-left")
    expect(found("pfeil")).to.include("arrow-left").and.not.to.include("mail")
    expect(found("qqqq")).to.be.empty
  })

  it("shows a message without a match and all icons again", async () => {
    const form = await openIcons()
    await find_(form, "qqqq")
    expect(popup(form)!.querySelector(".message")!.textContent).to.equal("No matches")
    await find_(form, "")
    expect(options(form).length).to.be.greaterThan(20)
  })

  it("jumps to a group", async () => {
    const form = await openIcons()
    const tab = query<HTMLButtonElement>(form, "icon", ".tabs button[title=Brands]")
    tab.click()
    await waitUntil(() => tab.classList.contains("active"))
    expect(grid(form).querySelector(".title")!.textContent).to.exist
    expect(names(form).some(name => name.startsWith("Brand "))).to.be.true
  })

  it("leaves the search for a group", async () => {
    const form = await openIcons()
    await find_(form, "mail")
    const tab = query<HTMLButtonElement>(form, "icon", ".tabs button[title=Arrows]")
    expect(tab.classList.contains("active")).to.be.false
    tab.click()
    await waitUntil(() => tab.classList.contains("active"))
    expect(search(form).value).to.equal("")
  })

  it("can be used with the keyboard", async () => {
    const form = await openIcons()
    await waitUntil(() => active(form) === search(form))
    press(search(form), "ArrowDown")
    expect(active(form)).to.equal(grid(form))
    const selected = () => grid(form).querySelector<HTMLElement>("#" + grid(form).getAttribute("aria-activedescendant"))
    const all = names(form)
    expect(selected()!.title).to.equal(all[0])
    press(grid(form), "ArrowRight")
    press(grid(form), "ArrowDown")
    await settled(form)
    expect(selected()!.title).to.equal(all[9])
    press(grid(form), "End")
    await waitUntil(() => selected()?.dataset.index == String(Number(selected()?.getAttribute("aria-setsize")) - 1))
    press(grid(form), "Home")
    await waitUntil(() => selected()?.dataset.index == "0")
    press(grid(form), "ArrowUp")
    expect(active(form)).to.equal(search(form))
    press(search(form), "ArrowDown")
    press(grid(form), "Enter")
    await settled(form)
    expect(form.value.icon.name).to.equal((await IconLibrary.get()).icons[0].name)
    expect(active(form)).to.equal(trigger(form))
  })

  it("picks the best match with Enter and does not submit the form", async () => {
    const form = await openIcons()
    const submits = record(form, "submit")
    press(search(form), "Enter")
    expect(popup(form)).to.exist
    await find_(form, "trash")
    press(search(form), "Enter")
    await settled(form)
    expect(form.value.icon.name).to.equal("trash")
    expect(submits).to.be.empty
  })

  it("closes with Escape", async () => {
    const form = await openIcons()
    press(search(form), "Escape")
    await settled(form)
    expect(popup(form)).to.be.null
    expect(active(form)).to.equal(trigger(form))
  })

  it("offers the icons used recently first", async () => {
    localStorage.setItem("formsey.recentIcons", '["mail", "does-not-exist", "trash"]')
    const form = await openIcons()
    expect(grid(form).querySelector(".title")!.textContent).to.equal("Recently used")
    expect(names(form).slice(0, 2)).to.deep.equal(["Mail", "Trash"])
    options(form)[1].click()
    expect(JSON.parse(localStorage.getItem("formsey.recentIcons")!)).to.deep.equal(["trash", "mail"])
  })

  it("ignores an unusable list of recent icons", async () => {
    localStorage.setItem("formsey.recentIcons", "{")
    const form = await openIcons()
    expect(grid(form).querySelector(".title")!.textContent).to.equal("General")
  })

  it("removes the icon unless it is required", async () => {
    const form = await openIcons({}, { icon: MAIL })
    query<HTMLButtonElement>(form, "icon", ".remove").click()
    await settled(form)
    expect(form.value.icon).to.be.undefined
    const required = await openIcons({ required: true }, { icon: MAIL })
    expect(popup(required)!.querySelector(".remove")).to.be.null
  })

  it("reports a missing icon", async () => {
    const form = await createForm([{ type: "icon", name: "icon", label: "Icon", required: true }])
    expect(form.validate(true)).to.be.false
    await settled(form)
    expect(find<IconField>(form, "icon").textContent).to.contain("Please select an option")
  })

  it("cannot be opened if it is disabled or read-only", async () => {
    for (const state of [{ disabled: true }, { readonly: true }]) {
      const form = await createForm([{ type: "icon", name: "icon", ...state }], { icon: MAIL })
      trigger(form).click()
      await settled(form)
      expect(popup(form)).to.be.null
    }
  })

  it("offers to try again if the icons cannot be loaded", async () => {
    const { load } = IconLibrary, error = console.error
    const cached = (IconLibrary as any).library;
    (IconLibrary as any).library = undefined
    IconLibrary.load = () => Promise.reject(new Error("offline"))
    console.error = () => { }
    try {
      const form = await createForm([{ type: "icon", name: "icon" }])
      trigger(form).click()
      await waitUntil(() => popup(form)?.querySelector("[role=alert]"))
      IconLibrary.load = async () => "#general\nmail|letter|M3 7l9 6"
      popup(form)!.querySelector<HTMLButtonElement>("[role=alert] button")!.click()
      await waitUntil(() => find<IconField>(form, "icon").querySelector(".icons"))
      expect(names(form)).to.deep.equal(["Mail"])
    } finally {
      IconLibrary.load = load
      console.error = error;
      (IconLibrary as any).library = cached
    }
  })

  it("is accessible while it is open", async () => {
    const form = await openIcons({}, { icon: MAIL })
    await expect(form).to.be.accessible()
  })
})

describe("icons in definitions", () => {
  it("accept the value of the field", async () => {
    const form = await createForm([{ type: "button", name: "send", text: "Send", icon: MAIL }])
    expect(query(form, "send", "path").getAttribute("d")).to.equal(MAIL.path)
  })

  it("never become markup", async () => {
    const div = await fixture(html`<div>${resolveIcon({ name: "x", path: '"><img src=x onerror=alert(1)>' })}</div>`)
    expect(div.querySelector("img")).to.be.null
  })

  it("ignore anything that is not an icon", () => {
    expect(resolveIcon(undefined)).to.be.undefined
    expect(resolveIcon("does not exist")).to.be.undefined
  })

  it("are outlines, also within styles for filled icons", async () => {
    const div = await fixture(html`<div style="fill:red">${drawIcon(MAIL.path)}</div>`)
    const style = getComputedStyle(div.querySelector("path")!)
    expect(style.fill).to.equal("none")
    expect(style.strokeWidth).to.equal("2px")
    for (const name of Object.keys(getIcons())) {
      const icon = await fixture(html`<div>${getIcon(name)}</div>`)
      expect(icon.querySelector("path")!.getAttribute("d"), name).to.match(/^M/)
    }
  })
})
