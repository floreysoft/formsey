import { registerDataSource } from '@formsey/core';

const KINDS = ["Invoice", "Offer", "Report", "Letter", "Contract"]
const OWNERS = ["Ada Lovelace", "Charles Babbage", "Grace Hopper"]
const FILES = Array.from({ length: 230 }, (_, i) => ({
  id: `file-${i}`,
  icon: "Copy",
  name: `${KINDS[i % 5]} ${1000 + i}`,
  owner: OWNERS[i % 3],
  changed: new Date(Date.now() - i * 5 * 3600000).toLocaleDateString(undefined, { day: "numeric", month: "short" })
}))

/** Behaves like a server: takes a moment, returns one page at a time and a cursor for the next one. */
registerDataSource("files", async ({ search = "", cursor, length }) => {
  await new Promise(resolve => setTimeout(resolve, 600))
  const matches = FILES.filter(file => file.name.toLowerCase().includes(search.toLowerCase()))
  const start = Number(cursor || 0), end = start + length
  return { items: matches.slice(start, end), cursor: end < matches.length ? String(end) : undefined }
})

/** Shows what happens if the server cannot be reached. */
registerDataSource("offline", async () => {
  await new Promise(resolve => setTimeout(resolve, 600))
  throw new Error("This data source always fails")
})
