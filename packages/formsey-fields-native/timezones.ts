import type { Option } from '@formsey/core';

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

/** The options of `timezone`. */
export function timezoneOptions(): Option[] {
  return options = options || createOptions()
}
