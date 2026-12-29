import { registerDataSource } from '@formsey/core';

const KINDS = ["Invoice", "Offer", "Report", "Letter", "Contract"]
const OWNERS = ["Ada Lovelace", "Charles Babbage", "Grace Hopper"]
const FILES = Array.from({ length: 230 }, (_, i) => ({
  id: `file-${i}`,
  icon: "Copy",
  name: `${KINDS[i % 5]} ${1000 + i}`,
  owner: OWNERS[i % 3],
  size: (i * 7919) % 5000,
  changed: new Date(Date.now() - i * 5 * 3600000).toISOString()
}))

/** Behaves like a server: takes a moment, returns one page at a time and a cursor for the next one. */
registerDataSource("files", async ({ search = "", filters = {}, keys, parameters, sortedBy, sortDirection, cursor, length }) => {
  await new Promise(resolve => setTimeout(resolve, 600))
  const contains = (value: unknown, text: string) => String(value).toLowerCase().includes(text.toLowerCase())
  if (keys) {
    // The names of files that have been picked before
    return { items: FILES.filter(file => keys.includes(file.id)) }
  }
  // Each folder has other files
  const kind = parameters?.folder && KINDS[[...parameters.folder].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % KINDS.length]
  const matches = FILES.filter((file: any) => (!kind || file.name.startsWith(kind)) && contains(file.name, search) && Object.entries(filters).every(([field, text]) => contains(file[field], text)))
  if (sortedBy) {
    const sign = sortDirection == "descending" ? -1 : 1
    matches.sort((a: any, b: any) => (a[sortedBy] > b[sortedBy] ? 1 : a[sortedBy] < b[sortedBy] ? -1 : 0) * sign)
  }
  const start = Number(cursor || 0), end = start + length
  return { items: matches.slice(start, end), cursor: end < matches.length ? String(end) : undefined }
})

/** The same files as options of a select. */
registerDataSource("names", async ({ search = "", keys, cursor, length }) => {
  await new Promise(resolve => setTimeout(resolve, 600))
  const matches = FILES.filter(file => keys ? keys.includes(file.id) : file.name.toLowerCase().includes(search.toLowerCase()))
  const start = Number(cursor || 0), end = start + length
  return { items: matches.slice(start, end).map(({ id, name }) => ({ value: id, label: name })), cursor: end < matches.length ? String(end) : undefined }
})

/** Folders with subfolders. The archive has many of them, one can never be opened. */
registerDataSource("folders", async ({ parent, cursor, length }) => {
  await new Promise(resolve => setTimeout(resolve, 600))
  if (parent?.id == "broken") {
    throw new Error("This folder always fails")
  }
  const count = parent?.id == "archive" ? 250 : 4
  const start = Number(cursor || 0), end = Math.min(count, start + length)
  const items = Array.from({ length: end - start }, (_, i) => ({ id: `${parent?.id}-${start + i}`, label: `${parent?.id == "archive" ? "Year" : "Folder"} ${start + i + 1}`, icon: "Copy", hasChildren: i % 2 == 0 }))
  return { items, cursor: end < count ? String(end) : undefined }
})

/** Shows what happens if the server cannot be reached. */
registerDataSource("offline", async () => {
  await new Promise(resolve => setTimeout(resolve, 600))
  throw new Error("This data source always fails")
})
