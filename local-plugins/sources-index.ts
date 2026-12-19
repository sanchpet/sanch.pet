// The relation between texts and their sources as plain data: a text names its sources in
// frontmatter `sources`, a source card lists the texts that named it. Nothing here reads
// Quartz or the file system.

import { timestamp } from "./feed-atom"
import { translationProblems } from "./translation"
import { isSource, isText, isUnknownType } from "./kinds"
import { languageOf } from "./languages"
import { neighbourPage, neighbourUrl, type Neighbours } from "./neighbour"
import { filed } from "./filing"
import { seriesProblems } from "./series-index"

export type Page = { slug: string; frontmatter: Record<string, unknown> }

// A link to a card, or a source that has no card and is named by its text.
export type Item = { target: string; label?: string } | { text: string }

// One line of a bibliography; `slug` is set when the source has a published card,
// `href` is its card on the other site.
export type Reference = {
  title: string
  slug?: string
  href?: string
  author?: string
  year?: string
}

export type Listing = { slug: string; title: string; type: string; published?: string }

export type Sources = {
  references: Map<string, Reference[]>
  // Per card: the texts that name it.
  texts: Map<string, Listing[]>
  problems: string[]
}

const WIKILINK = /^\[\[([^\]|]*)(?:\|([^\]]*))?\]\]$/
const LINKS = /\[\[([^\]|]+)(?:\|[^\]]*)?\]\]|\[[^\]]*\]\(([^)\s]+)\)/g

function scalar(value: unknown): string {
  return typeof value === "string" || typeof value === "number" ? String(value).trim() : ""
}

// By code unit, not by locale: the order must not depend on the build machine.
function compare(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

// Unquoted, YAML reads `[[card|label]]` as a list within a list, split further at each comma.
function unquoted(value: unknown): string {
  return Array.isArray(value) ? `[[${value.flat(Infinity).map(scalar).join(", ")}]]` : scalar(value)
}

export function parseSources(value: unknown): Item[] {
  const raw = value === undefined || value === null ? [] : Array.isArray(value) ? value : [value]
  return raw.flatMap((entry): Item[] => {
    const text = unquoted(entry)
    if (!text) return []
    const link = WIKILINK.exec(text)
    if (!link) return [{ text }]
    const label = link[2]?.trim()
    return [{ target: link[1].split("#")[0].trim(), ...(label ? { label } : {}) }]
  })
}

// Targets of the wikilinks and markdown links in a frontmatter value, however deep.
export function linkTargets(value: unknown): string[] {
  if (typeof value === "string") {
    return [...value.matchAll(LINKS)].map((match) => match[1] ?? match[2])
  }
  if (Array.isArray(value)) return value.flatMap(linkTargets)
  if (value !== null && typeof value === "object") return Object.values(value).flatMap(linkTargets)
  return []
}

// A link names a page by its file name, with or without folders in front. The stock resolver
// gives up when the name is not unique among slugs and aliases; here the pages in the reader's
// language come first, or all of them when it has none, the shortest path leading.
export function matchLink(
  target: string,
  lang: string | undefined,
  slugs: Iterable<string>,
): string[] {
  const name = filed(
    target
      .split("#")[0]
      .trim()
      .replace(/^\.?\//, "")
      .replace(/\.md$/, ""),
  )
  if (!name) return []
  const names = [name, `${name}/index`]
  const matches = [...slugs].filter((slug) =>
    names.some((n) => slug === n || slug.endsWith(`/${n}`)),
  )
  const own = matches.filter((slug) => languageOf(slug) === lang)
  return (own.length ? own : matches).sort((a, b) => a.length - b.length || compare(a, b))
}

export function resolveLink(
  target: string,
  lang: string | undefined,
  slugs: Iterable<string>,
): string | undefined {
  return matchLink(target, lang, slugs)[0]
}

// A property as a reader would see it: every name of a list, a wikilink by its label or name.
function names(value: unknown): string {
  const items = Array.isArray(value) ? value : [value]
  return items
    .map((item) => {
      const text = unquoted(item)
      const link = WIKILINK.exec(text)
      return link ? (link[2] ?? link[1].split("/").pop()!).trim() : text
    })
    .filter(Boolean)
    .join(", ")
}

function referenceTo(card: Page): Reference {
  const fm = card.frontmatter
  const year = scalar(fm.year)
  return {
    slug: card.slug,
    title: scalar(fm.title) || scalar([fm.aliases].flat()[0]) || card.slug.split("/").pop()!,
    ...(names(fm.author) ? { author: names(fm.author) } : {}),
    ...(year && year !== "0" ? { year } : {}),
  }
}

// «Author. Title. Year», the title apart so that it can carry the link to the card.
export function referenceParts(ref: Reference): { lead: string; title: string; tail: string } {
  const stop = (text: string) => (/[.!?…]$/.test(text) ? " " : ". ")
  return {
    lead: ref.author ? ref.author + stop(ref.author) : "",
    title: ref.title,
    tail: ref.year ? stop(ref.title).trimEnd() + " " + ref.year : "",
  }
}

function listingOf(page: Page): Listing {
  const fm = page.frontmatter
  const published = timestamp(fm.published) ?? timestamp(fm.created)
  return {
    slug: page.slug,
    title: scalar(fm.title) || page.slug,
    type: String(fm.type),
    ...(published ? { published } : {}),
  }
}

// A card that is on the other site: the line links to it there.
function beyond(target: string, others: Neighbours): Reference | undefined {
  const slug = neighbourPage(target, others)
  const frontmatter = slug ? others.get(slug)! : undefined
  if (!slug || !frontmatter || !isSource(frontmatter.type)) return undefined
  const { slug: _slug, ...ref } = referenceTo({ slug, frontmatter })
  return { ...ref, href: neighbourUrl(slug) }
}

// `pages` are the published pages, `others` those of the other site. `normalise` turns a link
// target into the form slugs have.
export function buildSources(
  pages: Page[],
  normalise = (target: string) => target,
  others: Neighbours = new Map(),
): Sources {
  const bySlug = new Map(pages.map((page) => [page.slug, page]))
  const cards = pages.filter((page) => isSource(page.frontmatter.type)).map((page) => page.slug)
  const sources: Sources = { references: new Map(), texts: new Map(), problems: [] }
  const problems = new Set<string>()

  for (const page of pages) {
    if (!isText(page.frontmatter.type)) continue
    const own = page.frontmatter.sources
    const lang = languageOf(page.slug)
    const seen = new Set<string>()
    const references: Reference[] = []
    for (const item of parseSources(own)) {
      let ref: Reference | undefined
      if ("text" in item) {
        ref = { title: item.text }
      } else {
        const matches = item.target ? matchLink(normalise(item.target), lang, cards) : []
        // A user's text in a log line stays quoted on one line: a runner reads `::` as a command.
        const source = `${page.slug}: source ${JSON.stringify(item.target)}`
        if (matches.length > 0) {
          ref = referenceTo(bySlug.get(matches[0])!)
          if (matches.length > 1) {
            problems.add(
              `${source} names several cards (${matches.join(", ")}), the first is taken: a folder in the link tells them apart`,
            )
          }
        } else if ((ref = beyond(normalise(item.target), others)) === undefined) {
          if (item.label) ref = { title: item.label }
          const fate = item.label ? "shown as text" : "left out: it has no label"
          problems.add(`${source} is not a published source card, ${fate}`)
        }
      }
      if (!ref) continue
      const card = ref.slug ?? ref.href
      const key = card ? `card ${card}` : `text ${ref.title}`
      if (seen.has(key)) continue
      seen.add(key)
      references.push(ref)
    }
    if (references.length === 0) continue
    sources.references.set(page.slug, references)
    for (const { slug } of references) {
      if (!slug) continue
      const texts = sources.texts.get(slug) ?? []
      texts.push(listingOf(page))
      sources.texts.set(slug, texts)
    }
  }
  sources.problems = [...problems]
  return sources
}

// The texts that name a source, newest first.
export function textsFor(listings: Listing[]): Listing[] {
  return [...listings].sort(
    (a, b) => compare(b.published ?? "", a.published ?? "") || compare(a.slug, b.slug),
  )
}

// What the build log says about the content: a `type` outside the registry, then the sources.
export function contentProblems(
  pages: Page[],
  normalise?: (target: string) => string,
  others: Neighbours = new Map(),
): string[] {
  const types = pages.flatMap(({ slug, frontmatter: { type } }) =>
    isUnknownType(type) ? [`${slug}: unknown type ${JSON.stringify(type)}`] : [],
  )
  const series = seriesProblems(new Map(pages.map((page) => [page.slug, page.frontmatter])))
  return [
    ...types,
    ...series,
    ...translationProblems(pages, others.keys()),
    ...buildSources(pages, normalise, others).problems,
  ]
}
