import { createField, customField, Field, getLibrary, LayoutController, ResponsivePanelFieldDefinition, SplitPanelDefinition, TabsFieldDefinition } from '@formsey/core';
import { state } from "lit/decorators.js";
import './PanelField';
import './SplitPanelField';
import './TabsField';

/** Tells the size to the panel, which has no layouts to choose from. */
class PanelController extends LayoutController {
  constructor(host: Field<ResponsivePanelFieldDefinition, any>, private readonly changed: (size: string) => void) {
    super(host)
  }

  protected sizeChanged(_host: Field<any, any>, size: string) {
    this.changed(size)
  }
}

/**
 * `<formsey-responsive-panel>`, field type `responsivePanel`: Shows two panels
 * side by side or, when there is not enough room, as tabs.
 */
@customField("formsey-responsive-panel")
export class ResponsivePanelField extends Field<ResponsivePanelFieldDefinition, { [key: string]: any }> {
  static container = true

  @state()
  private layout: "split" | "tabs" = "split"

  constructor() {
    super()
    this.addController(new PanelController(this, size => this.layout = size == "xs" || size == "s" ? "tabs" : "split"))
  }

  render() {
    if (this.definition) {
      const { first, second, reverse } = this.definition
      const definition = this.layout == "tabs" ?
        { type: "tabs", location: "bottom", expand: true, selections: reverse ? [second, first] : [first, second] } as TabsFieldDefinition :
        { type: "horizontalSplitPanel", first: { ...first, type: "panel" }, second: { ...second, type: "panel" } } as SplitPanelDefinition
      return createField({ library: this.library, context: this.context, settings: this.settings, definition, value: this.value, parentPath: this.path(), errors: this.errors, changeHandler: this.nestedChanged, inputHandler: this.nestedChanged, clickHandler: this.clicked, invalidHandler: this.invalid })
    }
  }
}

getLibrary("native").registerField("responsivePanel", "formsey-responsive-panel", ["@formsey/fields-native/ResponsivePanelField", "@formsey/fields-native/TabsField", "@formsey/fields-native/SplitPanelField", "@formsey/fields-native/PanelField"], {
  nestedFields: (definition: ResponsivePanelFieldDefinition) => [{ ...definition.first, type: "form" }, { ...definition.second, type: "form" }]
})
