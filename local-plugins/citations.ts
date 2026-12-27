// Author–year citations as plain data: a bracket in the text, «[Lamport, 1998]», names an
// entry of the page's bibliography. Nothing here reads Quartz or the file system.

import type { Reference } from "./sources-index"

export type Piece = string | { url: string }

const URL = /https?:\/\/[^\s<>"]+/g

// The addresses in a plain bibliography entry, apart from the text around them. Punctuation
// that ends the sentence or closes a bracket is not part of an address.
export function linkified(text: string): Piece[] {
  const pieces: Piece[] = []
  let from = 0
  for (const match of text.matchAll(URL)) {
    const url = match[0].replace(/[.,;:)]+$/, "")
    if (!/^https?:\/\/[^/]/.test(url)) continue
    if (match.index > from) pieces.push(text.slice(from, match.index))
    pieces.push({ url })
    from = match.index + url.length
  }
  if (from < text.length) pieces.push(text.slice(from))
  return pieces
}

export type Citation = { text: string; names: string[]; year: string }
export type Mark = string | Citation

const PARTICLE = "(?:(?:van|von|de|der|den|del|della|di|da|la|le|ter|ten)\\s+)*"
const NAME = `${PARTICLE}\\p{Lu}[\\p{L}'’-]*`
const BETWEEN = "(?:,\\s+(?:(?:and|и)\\s+)?|\\s+(?:and|&|и)\\s+)"
const NAMES = `${NAME}(?:${BETWEEN}${NAME})*(?:\\s+(?:et\\s+al\\.?|и\\s+др\\.?))?`
const ONE = `${NAMES},\\s+(?:1\\d|20)\\d{2}[a-z]?`
const BRACKET = new RegExp(`\\[(${ONE}(?:;\\s+${ONE})*)\\]`, "gu")
const PARTS = new RegExp(`(${NAMES}),\\s+(\\d{4}[a-z]?)`, "gu")
const SURNAME = /\p{Lu}[\p{L}'’-]*/gu

// A run of text cut at its citations: the brackets and what separates two works stay text.
export function citationsIn(text: string): Mark[] {
  const marks: Mark[] = []
  let from = 0
  const say = (to: number) => {
    if (to > from) marks.push(text.slice(from, to))
    from = to
  }
  for (const bracket of text.matchAll(BRACKET)) {
    const inside = bracket.index + 1
    for (const part of bracket[1].matchAll(PARTS)) {
      say(inside + part.index)
      marks.push({ text: part[0], names: part[1].match(SURNAME) ?? [], year: part[2] })
      from = inside + part.index + part[0].length
    }
  }
  say(text.length)
  return marks.some((mark) => typeof mark !== "string") ? marks : []
}

const whole = (word: string) =>
  new RegExp(
    `(?<![\\p{L}\\p{N}])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`,
    "u",
  )

// The positions of the entries a citation fits: every surname and the year, as whole words,
// in the text of a plain entry or in the author and year of a card.
export function cited(citation: Citation, references: Reference[]): number[] {
  const words = [...citation.names, citation.year].map(whole)
  return references.flatMap((ref, at) => {
    const told = ref.slug || ref.href ? `${ref.author ?? ""} ${ref.year ?? ""}` : ref.title
    return words.every((word) => word.test(told)) ? [at] : []
  })
}

export const anchorOf = (at: number) => `source-${at + 1}`

// The entry of the bibliography a page address names, if it names one.
export const entryAt = (hash: string): string | undefined =>
  /^#source-[1-9]\d*$/.test(hash) ? hash.slice(1) : undefined
