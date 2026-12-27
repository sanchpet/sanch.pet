import type { BasesEntry } from "@quartz-community/bases-page"
import type { ShelfGroup } from "./geometry"
import { dayOf } from "../feed-atom"
import { languageOf, type Language } from "../languages"

// What the shelves make of the base's entries, apart from drawing them.

// A property as a reader would see it: the first of a list, a wikilink by its name.
export function plain(value: unknown): string {
  const first = Array.isArray(value) ? value[0] : value
  if (typeof first !== "string" && typeof first !== "number") return ""
  const text = String(first).trim()
  const link = /^\[\[([^\]|]*)(?:\|([^\]]*))?\]\]$/.exec(text)
  return link ? (link[2] ?? link[1].split("/").pop()!).trim() : text
}

export interface Shelved {
  entry: BasesEntry
  foreign: boolean
}

// What names a card on the shelves. It dropped the card's language folder while there was one.
export const withoutLanguage = (slug: string) => slug
export const statusOf = (book: Shelved) =>
  typeof book.entry.properties.status === "string" ? book.entry.properties.status : ""
// A book begun or waiting is not on the shelves.
export const shelved = (book: Shelved) => !["later", "in-progress"].includes(statusOf(book))

// A card written in another language than the shelf's page is marked on it.
export function ownLanguage(entries: BasesEntry[], lang: Language): Shelved[] {
  return entries.map((entry) => ({ entry, foreign: languageOf(entry.slug) !== lang }))
}

// A section is named in each card's own language. A card shown on a shelf of the other
// language takes the name its translated neighbours give the same section there.
export function sectionNames(
  entries: BasesEntry[],
  property: string | undefined,
  lang: Language,
): Map<string, string> {
  const key = property?.replace(/^note\./, "")
  const names = new Map<string, string>()
  if (!key) return names
  const own = new Map<string, string>()
  for (const entry of entries)
    if (languageOf(entry.slug) === lang)
      own.set(withoutLanguage(entry.slug), plain(entry.properties[key]))
  for (const entry of entries) {
    const translated = own.get(withoutLanguage(entry.slug))
    const name = plain(entry.properties[key])
    if (languageOf(entry.slug) !== lang && translated && name && !names.has(name))
      names.set(name, translated)
  }
  return names
}

// How many texts of the site name the card as a source; the build writes it into the card.
export const writingsOf = (book: Shelved) =>
  typeof book.entry.properties.writings === "number" ? book.entry.properties.writings : 0

// The order of books wherever they stand together: the most written about first, then the
// one finished last, then by author. A book without a day of finishing comes after the dated.
export function ranked(books: Shelved[]): Shelved[] {
  const finished = (book: Shelved) => dayOf(book.entry.properties.finished) ?? ""
  const author = (book: Shelved) => plain(book.entry.properties.author)
  return [...books].sort(
    (a, b) =>
      writingsOf(b) - writingsOf(a) ||
      finished(b).localeCompare(finished(a)) ||
      author(a).localeCompare(author(b)),
  )
}

// The books come ranked, so the shelves take their order from the group value itself.
export function grouped(
  books: Shelved[],
  property: string | undefined,
  descending: boolean,
  names: ReadonlyMap<string, string> = new Map(),
): ShelfGroup<Shelved>[] {
  const key = property?.replace(/^note\./, "")
  const groups = new Map<string, Shelved[]>()
  for (const book of books) {
    const own = key ? plain(book.entry.properties[key]) : ""
    const name = book.foreign ? (names.get(own) ?? own) : own
    groups.set(name, [...(groups.get(name) ?? []), book])
  }
  const named = [...groups].sort(
    ([a], [b]) => (a === "" ? 1 : b === "" ? -1 : a.localeCompare(b)) * (descending ? -1 : 1),
  )
  return named.map(([label, members]) => ({
    label: label || null,
    books: members.map((item) => ({ path: withoutLanguage(item.entry.slug), item })),
  }))
}
