// Formsey playground: renders example forms from the workspace sources and
// shows the value and the events a host application would receive.
//
// Importing a field package registers its components in the "native" library
// as a side effect, so the imports below are all the setup that is needed.
import '@formsey/fields-native';
import '@formsey/fields-icon';
import '@formsey/fields-native-extended';
import '@formsey/fields-compound';
import '@formsey/fields-material';
import '@formsey/fields-vaadin';
// Vaadin 25 components are unstyled until a theme stylesheet is loaded
import '@vaadin/vaadin-lumo-styles/lumo.css';
import { FieldClickEvent, getLibrary, InvalidError, type Form } from '@formsey/core';
import { EXAMPLES, logEntry } from './examples';
import { createSettings } from './settings';
import { StepsField } from './StepsField';

const form = document.querySelector<Form>('#form')!
const nav = document.querySelector<HTMLElement>('#examples')!
const valueView = document.querySelector<HTMLElement>('#value')!
const eventView = document.querySelector<HTMLElement>('#events')!
const definitionView = document.querySelector<HTMLElement>('#definition')!
const validateButton = document.querySelector<HTMLButtonElement>('#validate')!
const errorsButton = document.querySelector<HTMLButtonElement>('#errors')!
const modeButton = document.querySelector<HTMLButtonElement>('#mode')!
const libraryList = document.querySelector<HTMLSelectElement>('#library')!

let mode: "light" | "dark" = "light"
let errorLayout: "pill" | "line" = "pill"
const eventLog: string[] = []

/** Formsey events are CustomEvents that reuse native event names. */
function detail(e: Event): any {
  return (e as unknown as CustomEvent).detail
}

function log(message: string) {
  eventLog.unshift(message)
  eventLog.length = Math.min(eventLog.length, 30)
  eventView.textContent = eventLog.join("\n")
}

function showValue() {
  valueView.textContent = JSON.stringify(form.value ?? {}, null, 2)
}

function show(index: number) {
  const example = EXAMPLES[index]
  // Clone so edits made by the form never leak back into the example.
  form.value = structuredClone(example.value ?? {})
  form.definition = structuredClone(example.definition)
  definitionView.textContent = JSON.stringify(example.definition, null, 2)
  nav.querySelectorAll('button').forEach((button, i) => button.setAttribute('aria-current', String(i == index)))
  location.hash = String(index)
  showValue()
}

function applySettings() {
  document.documentElement.dataset.mode = mode
  form.settings = createSettings(mode, errorLayout)
  errorsButton.textContent = errorLayout == "pill" ? "Errors as lines" : "Errors as pills"
  modeButton.textContent = mode == "light" ? "Dark mode" : "Light mode"
}

EXAMPLES.forEach((example, index) => {
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = example.title
  button.addEventListener('click', () => show(index))
  nav.append(button)
})

// "input" fires while typing, "change" once a value is committed. Both carry
// the path of the field that changed and the complete form value.
form.addEventListener('input', e => {
  showValue()
  log(`input   ${detail(e).name}`)
})
form.addEventListener('change', e => {
  showValue()
  log(`change  ${detail(e).name}`)
})
form.addEventListener('click', e => {
  const name = detail(e)?.name
  if (name) log(`click   ${name}`)
  if (name == "addEntry") {
    const definition = structuredClone(form.definition!) as any
    const { items } = definition.fields[0]
    items.push(logEntry(items.length))
    form.definition = definition
  }
  // The button is busy until the promise is settled. A rejected one shows its text below the button
  if (e instanceof FieldClickEvent && name == "wait") {
    e.waitUntil(new Promise(resolve => setTimeout(resolve, 2000)))
  }
  if (e instanceof FieldClickEvent && name == "fail") {
    e.waitUntil(new Promise((_, reject) => setTimeout(() => reject(new InvalidError("The server is not available")), 1000)))
  }
  if (name == "parts.accept") {
    (form.findField("steps") as StepsField).add(detail(e).value.label)
  }
})
// Fired by a tree with `draggable`. The steps show where the item would be added
form.addEventListener('drag', e => {
  const steps = form.findField("steps")
  if (steps instanceof StepsField) {
    const place = steps.sorter.offer(detail(e))
    if (detail(e).phase == "drop") log(`drop    ${detail(e).value.id}: ${place}`)
  }
})
// Fired by reportValidity()/checkValidity(); detail maps field paths to errors.
form.addEventListener('invalid', e => {
  const errors = detail(e) as Map<string, { validityMessage: string }>
  errors.forEach((error, path) => log(`invalid ${path}: ${error.validityMessage}`))
})

// Fired by a submit button if the form is valid. Without an `action` nothing is sent.
form.addEventListener('submit', e => log(`submit  ${JSON.stringify(detail(e).value)}`))
form.addEventListener('reset', () => log("reset"))

validateButton.addEventListener('click', () => {
  // Marks the invalid fields, moves the focus to the first one and fires "invalid"
  if (form.reportValidity()) log("valid")
})
errorsButton.addEventListener('click', () => {
  errorLayout = errorLayout == "pill" ? "line" : "pill"
  applySettings()
})
// The library can be replaced at any time: the form keeps its value and its errors
libraryList.addEventListener('change', () => {
  form.library = getLibrary(libraryList.value)
  const address = new URL(location.href)
  address.searchParams.set("library", libraryList.value)
  history.replaceState(null, "", address)
})
modeButton.addEventListener('click', () => {
  mode = mode == "light" ? "dark" : "light"
  applySettings()
})

const parameters = new URLSearchParams(location.search)
mode = parameters.get("mode") == "dark" ? "dark" : "light"
libraryList.value = ["material", "vaadin"].find(name => name == parameters.get("library")) ?? "native"
form.library = getLibrary(libraryList.value)
applySettings()
show(Math.min(Number(location.hash.slice(1)) || 0, EXAMPLES.length - 1))
