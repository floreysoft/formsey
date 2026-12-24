import type { Field, FieldDefinition, Form, Settings } from "@formsey/core";
import { getLibrary } from "@formsey/core";
import { expect, fixture, html, waitUntil as waitFor } from "@open-wc/testing";
import "chai-a11y-axe";

export const OPTIONS = [{ label: "Red", value: "red" }, { label: "Green", value: "green" }, { label: "Blue", value: "blue" }]

/** Renders fields in a form of the given library. */
export async function createForm(fields: { [key: string]: any }[], value?: any, library = "native", settings: Settings = {}): Promise<Form> {
  const form = await fixture<Form>(html`<formsey-form .library=${getLibrary(library)} .settings=${settings} .definition=${{ type: "form", fields } as FieldDefinition} .value=${value}></formsey-form>`)
  await settled(form)
  return form
}

/** Waits until everything has been rendered, including components with timers of their own. */
export async function settled(form: Form) {
  for (let i = 0; i < 3; i++) {
    await form.updateComplete
    await new Promise(resolve => setTimeout(resolve, 5))
  }
}

/** Waits for something that takes longer if the computer is busy, e.g. until a page or the icons are loaded. */
export function waitUntil(condition: () => unknown, message?: string) {
  return waitFor(condition as () => boolean, message, { timeout: 15000 })
}

export function find<T = Field<any, any>>(form: Form, path: string): T {
  const field = form.findField(path)
  expect(field, `field ${path}`).to.exist
  return field as T
}

/** The first element within a field that matches the selector. */
export function query<T extends HTMLElement = HTMLInputElement>(form: Form, path: string, selector: string): T {
  const element = find(form, path).querySelector<T>(selector)
  expect(element, `${selector} in ${path}`).to.exist
  return element!
}

/** Records the events of a form. */
export function record(form: Form, type: string): any[] {
  const events: any[] = []
  form.addEventListener(type, e => {
    if (e instanceof CustomEvent) {
      events.push(e.detail)
    }
  })
  return events
}

/** Enters text like a user does. */
export function type(input: HTMLInputElement | HTMLTextAreaElement, text: string) {
  input.focus()
  input.value = text
  input.dispatchEvent(new Event("input", { bubbles: true, composed: true }))
  input.dispatchEvent(new Event("change", { bubbles: true }))
}

export function press(element: Element, key: string) {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, composed: true, cancelable: true })
  element.dispatchEvent(event)
  return event
}

/** Shows the end of all animations and transitions at once. They do not run in a tab in the background. */
export function finishAnimations(form: Form) {
  const roots = [document, ...[...form.querySelectorAll("*")].map(element => element.shadowRoot).filter(root => !!root)]
  roots.flatMap(root => root.getAnimations()).filter(animation => animation.effect?.getComputedTiming().endTime !== Infinity).forEach(animation => animation.finish())
}

/** Checks the accessibility of the whole form. */
export async function accessible(form: Form) {
  // The contrast is wrong while something fades in
  finishAnimations(form)
  await (<any>expect(form).to.be).accessible({ ignoredRules: ["region"] })
}
