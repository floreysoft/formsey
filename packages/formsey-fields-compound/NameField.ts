import { CompoundField, customField, FieldDefinition, getLibrary, InputFieldDefinition, translate } from '@formsey/core';

export interface NameFieldDefinition extends FieldDefinition {
  includePrefix?: boolean
  includeAdditionalName?: boolean
  includeSuffix?: boolean
}

export interface PersonalName {
  prefix?: string
  givenName?: string
  additionalName?: string
  familyName?: string
  suffix?: string
}

function createFields(definition: NameFieldDefinition): FieldDefinition[] {
  const parts: [keyof PersonalName, InputFieldDefinition["autocomplete"], boolean | undefined][] = [
    ["prefix", "honorific-prefix", definition.includePrefix],
    ["givenName", "given-name", true],
    ["additionalName", "additional-name", definition.includeAdditionalName],
    ["familyName", "family-name", true],
    ["suffix", "honorific-suffix", definition.includeSuffix]
  ]
  return parts.filter(([, , include]) => include).map(([name, autocomplete]) => ({ type: "string", name, label: translate("formsey.name." + name), autocomplete } as InputFieldDefinition))
}

/**
 * `<formsey-name>`, field type `name`: A personal name made of given and
 * family name plus optional prefix, additional name and suffix.
 */
@customField("formsey-name")
export class NameField extends CompoundField<NameFieldDefinition, PersonalName> {
  protected createFields(): FieldDefinition[] {
    return createFields(this.definition!)
  }
}

getLibrary("native").registerField("name", "formsey-name", "@formsey/fields-compound/NameField", { nestedFields: createFields })
