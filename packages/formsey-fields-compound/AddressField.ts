import { CompoundField, customField, FieldDefinition, getLibrary, InputFieldDefinition, translate } from '@formsey/core';

/** Every part of the address has a flag to include it and an optional label. */
export interface AddressFieldDefinition extends FieldDefinition {
  includeAddressLine1?: boolean
  includeAddressLine2?: boolean
  includeCity?: boolean
  includeState?: boolean
  includePostalCode?: boolean
  includeCountry?: boolean
  labelAddressLine1?: string
  labelAddressLine2?: string
  labelCity?: string
  labelState?: string
  labelPostalCode?: string
  labelCountry?: string
}

export interface Address {
  addressLine1?: string
  addressLine2?: string
  city?: string
  postalCode?: string
  state?: string
  country?: string
}

const PARTS: [keyof Address, InputFieldDefinition["autocomplete"]][] = [
  ["addressLine1", "address-line1"],
  ["addressLine2", "address-line2"],
  ["city", "address-level2"],
  ["postalCode", "postal-code"],
  ["state", "address-level1"],
  ["country", "country-name"]
]

function createFields(definition: AddressFieldDefinition): FieldDefinition[] {
  return PARTS.flatMap(([name, autocomplete]) => {
    const suffix = name[0].toUpperCase() + name.slice(1)
    const { ["include" + suffix]: include, ["label" + suffix]: label } = definition as any
    return include ? [{ type: "string", name, label: label || translate("formsey.address." + name), autocomplete } as InputFieldDefinition] : []
  })
}

/**
 * `<formsey-address>`, field type `address`: An address made of optional
 * lines, city, state, postal code and country.
 */
@customField("formsey-address")
export class AddressField extends CompoundField<AddressFieldDefinition, Address> {
  protected createFields(): FieldDefinition[] {
    return createFields(this.definition!)
  }
}

getLibrary("native").registerField("address", "formsey-address", "@formsey/fields-compound/AddressField", { nestedFields: createFields })
