import { customField, FieldClickEvent, getLibrary, InputFieldDefinition, LabeledField, MenuItem } from '@formsey/core';
import { openMenu, Sorter } from '@formsey/fields-native';
import { html } from 'lit';
import { repeat } from 'lit/directives/repeat.js';

interface Step {
  id: string
  label: string
}

let nextId = 1

/**
 * A field of an application: a list of steps with everything a `Sorter` and
 * `openMenu` can do. The whole step is the handle, "Start" stays the first one,
 * items of a tree can be dropped in the list, and a right click opens a menu. A
 * finger that is held drags the step, so there is also a button for the menu.
 */
@customField("demo-steps")
export class StepsField extends LabeledField<InputFieldDefinition, Step[]> {
  static group = true

  readonly sorter = new Sorter<{ label: string }>(this, () => this.querySelector<HTMLElement>(".steps"), () => this.steps, (from, to) => this.move(from, to), {
    handle: index => this.steps[index],
    canMove: (from, to) => from > 0 && to > 0,
    canInsert: (item, to) => to > 0,
    insert: (item, to) => this.add(item.label, to),
    scroll: () => this.querySelector<HTMLElement>(".area")
  })

  private get steps(): HTMLElement[] {
    return [...this.querySelectorAll<HTMLElement>(".step")]
  }

  add(label: string, to = this.value?.length ?? 0) {
    const steps = [...this.value ?? []]
    steps.splice(to, 0, { id: "new" + nextId++, label })
    this.commit(steps)
  }

  private move(from: number, to: number) {
    const steps = [...this.value ?? []]
    steps.splice(to, 0, ...steps.splice(from, 1))
    this.commit(steps)
  }

  protected renderField() {
    return html`<style>
      demo-steps .area { max-height: 260px; overflow: auto; border: 1px solid var(--formsey-border); border-radius: var(--formsey-border-radius); }
      demo-steps .steps { display: flex; flex-direction: column; gap: 6px; padding: 6px; }
      demo-steps .step { display: flex; align-items: center; justify-content: space-between; padding: 2px 2px 2px 10px; user-select: none; cursor: grab; border: 1px solid var(--formsey-border); border-radius: var(--formsey-border-radius); background: var(--formsey-background); }
      demo-steps .step:focus-visible { outline: 2px solid var(--formsey-accent-color); }
      demo-steps .step button { width: 2.75em; height: 2.75em; border: 0; border-radius: var(--formsey-border-radius); color: inherit; background: none; cursor: pointer; }
      demo-steps .step button:is(:hover, :focus-visible) { background: var(--formsey-shade); }
      demo-steps [sorting]>.step { transition: transform 0.2s ease-out; }
      demo-steps [sorting]>.step[dragged] { position: relative; z-index: 1; cursor: grabbing; box-shadow: 0 2px 8px #0000004d; transition: none; }
      @media (prefers-reduced-motion: reduce) { demo-steps [sorting]>.step { transition: none; } }
    </style>
    <div class="area"><div class="steps" role="list" aria-labelledby=${this.labelId}>${repeat(this.value ?? [], step => step.id, (step, i) => html`<div class="step" role="listitem" tabindex="0" ?dragged=${this.sorter.dragged === i} @contextmenu=${(e: MouseEvent) => this.showMenu(e, i)}>${step.label}<button type="button" aria-haspopup="menu" aria-label="Menu for ${step.label}" @click=${(e: MouseEvent) => this.showMenu(e, i, e.currentTarget as Element)}><svg viewBox="0 0 16 16" width="16" aria-hidden="true"><path fill="currentColor" d="M7 2h2v2H7zM7 7h2v2H7zM7 12h2v2H7z"/></svg></button></div>`)}</div></div>`
  }

  /** The button, a right click, the menu key or Shift+F10: everything can be done without dragging as well. */
  private async showMenu(e: MouseEvent, index: number, button?: Element) {
    e.preventDefault()
    e.stopPropagation()
    const steps = this.value ?? []
    const items: MenuItem[] = [
      { name: "up", text: "Move up", icon: "Sort ascending", disabled: index < 2 },
      { name: "down", text: "Move down", icon: "Sort descending", disabled: index == 0 || index == steps.length - 1 },
      { separator: true },
      { name: "remove", text: "Remove", icon: "Delete", disabled: index == 0 }
    ]
    const item = await openMenu(items, button ?? e, { label: steps[index].label, container: this })
    if (item) {
      item.name == "remove" ? this.commit(steps.filter((step, i) => i != index)) : this.move(index, item.name == "up" ? index - 1 : index + 1)
      this.dispatchEvent(new FieldClickEvent(`${this.path()}.${item.name}`, steps[index]))
      // An element that has been moved or removed loses the focus
      await this.updateComplete
      this.steps[(this.value ?? []).indexOf(steps[index])]?.focus()
    }
  }
}

getLibrary("native").registerField("steps", "demo-steps", "StepsField")
