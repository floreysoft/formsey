import { customField, getLibrary, Image, ImagesFieldDefinition, LabeledField, translate } from '@formsey/core';
import { html } from "lit";
import { state } from "lit/decorators.js";
import { ifDefined } from 'lit/directives/if-defined.js';
import { live } from 'lit/directives/live.js';
import { moveFocus } from './helpers';

/**
 * `<formsey-images>`, field type `images`: Selects one or, with `multiple`,
 * several images from a responsive grid. The value is the selected value or an
 * array.
 */
@customField("formsey-images")
export class ImagesField extends LabeledField<ImagesFieldDefinition, string[] | string> {
  static group = true
  static multiline = true

  @state()
  private width = 0

  private readonly resizeObserver = new ResizeObserver(entries => {
    const width = entries[0].contentRect.width
    // The number of columns changes the height, which the observer reports as an error within the same frame
    requestAnimationFrame(() => this.width = width)
  })

  private get selected(): string[] {
    return Array.isArray(this.value) ? this.value : this.value ? [this.value] : []
  }

  private get columns(): number {
    const { columnWidth = 150, minColumns = 1, maxColumns = 4 } = this.definition || {}
    return Math.max(minColumns, Math.min(maxColumns, Math.round(this.width / columnWidth)))
  }

  protected firstUpdated() {
    this.width = this.getBoundingClientRect().width
  }

  connectedCallback() {
    super.connectedCallback()
    this.resizeObserver.observe(this)
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    this.resizeObserver.disconnect()
  }

  renderField() {
    return html`<div class="ifi" role="group" aria-labelledby=${ifDefined(this.labelledBy)} aria-label=${ifDefined(this.accessibleName)} aria-describedby=${ifDefined(this.describedBy)} style="columns:${this.columns} auto" @keydown=${this.keyDown}>${this.definition?.images?.map((image, i) => {
      const value = imageValue(image)
      const id = `${this.controlId}-${i}`
      return value ? html`<div class="ic"><input class="hid" type="checkbox" id=${id} .checked=${live(this.selected.includes(value))} ?disabled=${this.locked} @change=${(e: Event) => this.select(e, value)} @input=${(e: Event) => e.stopPropagation()} @focus=${this.focused} @blur=${this.blurred}><label for=${id}><img src=${ifDefined(image.src)} alt=${image.alt ?? (image.label ? "" : value)}>${image.label}</label></div>` : undefined
    })}</div>`;
  }

  protected get requiredMessage() {
    return translate("formsey.requiredSelection")
  }

  private select(e: Event, value: string) {
    e.stopPropagation()
    const checked = (<HTMLInputElement>e.currentTarget).checked
    if (this.definition?.multiple) {
      const values = (this.definition.images || []).map(imageValue)
      this.commit(values.filter((item): item is string => !!item && (item === value ? checked : this.selected.includes(item))))
    } else {
      this.commit(checked ? value : undefined)
    }
    // The other images have to be deselected
    this.requestUpdate()
  }

  private keyDown(e: KeyboardEvent) {
    if (e.key == "Enter") {
      e.preventDefault();
      (<HTMLInputElement>e.target).click()
    } else {
      moveFocus(e, [...this.renderRoot.querySelectorAll("input")], true)
    }
  }
}

function imageValue(image: Image): string | undefined {
  return image.value || image.label
}

getLibrary("native").registerField("images", "formsey-images", "@formsey/fields-native/ImagesField")
