import { customField, getLibrary, Option } from '@formsey/core';
import { SelectField } from './SelectField';

let options: Option[] | undefined

/** All time zones known to the browser with their current offset, ordered by offset. */
function createOptions(): Option[] {
  const now = new Date()
  return Intl.supportedValuesOf("timeZone").map(value => {
    const name = new Intl.DateTimeFormat("en-US", { timeZone: value, timeZoneName: "longOffset" }).formatToParts(now).find(part => part.type == "timeZoneName")?.value || "GMT"
    const [, sign, hours, minutes] = name.match(/([+-])(\d+):(\d+)/) || ["", "+", "00", "00"]
    return { value, label: `(GMT${sign}${hours}:${minutes}) ${value.replaceAll("_", " ")}`, offset: (sign == "-" ? -1 : 1) * (+hours * 60 + +minutes) }
  }).sort((a, b) => a.offset - b.offset || a.label.localeCompare(b.label)).map(({ label, value }) => ({ label, value }))
}

/** `<formsey-timezone>`, field type `timezone`: Selects an IANA time zone. */
@customField("formsey-timezone")
export class TimezoneField extends SelectField {
  protected searchThreshold = 10

  protected get options(): Option[] {
    return options = options || createOptions()
  }
}

getLibrary("native").registerField("timezone", "formsey-timezone", "@formsey/fields-native/TimezoneField")
