import { customField, getLibrary, LinkFieldDefinition } from '@formsey/core';
import { ButtonField } from './ButtonField';

/**
 * `<formsey-link>`, field type `link`: Text that can be clicked. Does the same
 * as a button, but looks like a link and is only as wide as its text.
 */
@customField("formsey-link")
export class LinkField extends ButtonField {
  protected get fieldType(): string {
    return this.definition!.type || "link"
  }

  protected get classes(): Record<string, boolean> {
    const { align = "left" } = this.definition! as LinkFieldDefinition
    return { ...super.classes, link: true, left: align == "left", right: align == "right" }
  }
}

getLibrary("native").registerField("link", "formsey-link", "@formsey/fields-native/LinkField")
