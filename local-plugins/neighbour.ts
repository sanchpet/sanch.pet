import fs from "node:fs"
import path from "node:path"
import type { BuildCtx } from "../quartz/util/ctx"
import { filed } from "./filing"
import { HOSTS, OTHER_LANGUAGE, type Language } from "./languages"
import { originalOf } from "./translation"

// The other site's published pages, address → the frontmatter a link to them needs. Filing
// (scripts/filing) sees the texts of both sites and leaves this file in the build's checkout;
// quartz.config.yaml keeps it out of the output. Without it a site stands alone.
export const NEIGHBOUR_FILE = "neighbour.json"
export const NEIGHBOUR_FIELDS = [
  "type",
  "title",
  "aliases",
  "author",
  "year",
  "original",
  "formerly",
  "tags",
]

export type Neighbours = Map<string, Record<string, unknown>>

// Keyed by the file list, which a rebuild under --serve replaces on the same context.
const read = new WeakMap<object, Neighbours>()
export function neighbours(ctx: BuildCtx): Neighbours {
  let pages = read.get(ctx.allFiles)
  if (!pages) {
    const file = path.join(ctx.argv.directory, NEIGHBOUR_FILE)
    pages = new Map(
      fs.existsSync(file) ? Object.entries(JSON.parse(fs.readFileSync(file, "utf8"))) : [],
    )
    read.set(ctx.allFiles, pages)
  }
  return pages
}

export function neighbourUrl(slug: string, lang: Language = OTHER_LANGUAGE): string {
  return `https://${HOSTS[lang]}/${encodeURI(slug.replace(/(^|\/)index$/, "$1"))}`
}

// The other site's page a link means: by its address, or by its name with any folders in front.
export function neighbourPage(target: string, pages: Neighbours): string | undefined {
  const name = filed(target)
  if (!name) return undefined
  const names = [name, `${name}/index`]
  const exact = names.find((n) => pages.has(n))
  if (exact) return exact
  return [...pages.keys()]
    .filter((slug) => names.some((n) => slug.endsWith(`/${n}`)))
    .sort((a, b) => a.length - b.length)[0]
}

// The same text on the other site, whichever of the two names the other in `original`.
export function counterpart(
  slug: string,
  original: unknown,
  own: Set<string>,
  pages: Neighbours,
): string | undefined {
  const named = originalOf(original, new Set(pages.keys()))
  if (named) return named
  return [...pages].find(([, fm]) => fm.original && originalOf(fm.original, own) === slug)?.[0]
}
