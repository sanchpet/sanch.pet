// The texts named and not written yet, as plain data: what each is planned from, what links
// to it and where it stands among the others. Nothing here reads Quartz or the file system.

import { dayOf } from "./feed-atom"
import { isSource } from "./kinds"
import { languageOf } from "./languages"
import { matchLink, parseSources, type Page } from "./sources-index"

export type Draft = {
  slug: string
  title: string
  // The published source cards its `sources` name.
  cards: string[]
  // Its `tags`, as the note has them.
  tags: string[]
  // The day it was set aside, when it was.
  dropped?: string
}

export type Linker = { slug: string; type?: unknown }

export type Standing = { draft: Draft; rank: number; linkers: Linker[] }

// What a link to a draft is worth. A draft a source card stands behind is part of something
// larger and has its material gathered; an evergreen note that needs it weighs more than a
// passing mention.
export const WEIGHTS = { planned: 3, evergreen: 2, other: 1 } as const

function titleOf({ slug, frontmatter }: Page): string {
  const named = [frontmatter.title, frontmatter.aliases]
    .flat()
    .find((value) => typeof value === "string" && value.trim())
  return typeof named === "string" ? named.trim() : slug.split("/").pop()!
}

// A note's tags are a list or one word; a nested tag keeps its path.
function tagsOf(value: unknown): string[] {
  const tags = (Array.isArray(value) ? value : [value])
    .filter((tag): tag is string | number => typeof tag === "string" || typeof tag === "number")
    .map((tag) => String(tag).trim().replace(/^#/, ""))
    .filter(Boolean)
  return [...new Set(tags)]
}

// `unwritten` and `published` as the site classes them; `normalise` turns a link target into
// the form slugs have.
export function draftsOf(
  unwritten: Page[],
  published: Page[],
  normalise = (target: string) => target,
): Draft[] {
  const cards = published.filter((page) => isSource(page.frontmatter.type)).map(({ slug }) => slug)
  return unwritten.map((page) => {
    const lang = languageOf(page.slug)
    const named = parseSources(page.frontmatter.sources).flatMap((item) =>
      "target" in item && item.target
        ? matchLink(normalise(item.target), lang, cards).slice(0, 1)
        : [],
    )
    // `dropped: true` sets a draft aside as well; it only has no day to show.
    const dropped = page.frontmatter.dropped
    const day = dayOf(dropped)
    return {
      slug: page.slug,
      title: titleOf(page),
      cards: [...new Set(named)],
      tags: tagsOf(page.frontmatter.tags),
      ...(day ? { dropped: day } : dropped ? { dropped: "" } : {}),
    }
  })
}

export function rankOf(draft: Draft, linkers: Linker[]): number {
  return (
    (draft.cards.length > 0 ? WEIGHTS.planned : 0) +
    linkers.reduce(
      (sum, { type }) => sum + (type === "evergreen" ? WEIGHTS.evergreen : WEIGHTS.other),
      0,
    )
  )
}

// By code unit, not by locale: the order must not depend on the build machine.
const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)

// `links` gives, per page of the site, the slugs it links to. Highest rank first.
export function standings(drafts: Draft[], links: (Linker & { links: string[] })[]): Standing[] {
  return drafts
    .map((draft) => {
      const linkers = links
        // A card the draft is planned from lists it, and that listing is not a second vote.
        .filter(
          (page) =>
            page.slug !== draft.slug &&
            !draft.cards.includes(page.slug) &&
            page.links.includes(draft.slug),
        )
        .map(({ slug, type }) => ({ slug, type }))
        .sort((a, b) => compare(a.slug, b.slug))
      return { draft, rank: rankOf(draft, linkers), linkers }
    })
    .sort((a, b) => b.rank - a.rank || compare(a.draft.title, b.draft.title))
}

// Every tag the drafts carry, in order.
export function tagsAmong(drafts: Draft[]): string[] {
  return [...new Set(drafts.flatMap((draft) => draft.tags))].sort(compare)
}

// Where each draft stands when the list is read by title: its slug to its place.
export function placesByTitle(drafts: Draft[]): Map<string, number> {
  const sorted = [...drafts].sort((a, b) => compare(a.title.toLowerCase(), b.title.toLowerCase()))
  return new Map(sorted.map((draft, at) => [draft.slug, at]))
}

// The drafts a source card stands behind, in the order of their titles.
export function plannedFor(card: string, drafts: Draft[]): Draft[] {
  return drafts
    .filter((draft) => draft.dropped === undefined && draft.cards.includes(card))
    .sort((a, b) => compare(a.title, b.title))
}
