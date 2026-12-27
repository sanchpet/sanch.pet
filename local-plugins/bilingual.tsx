import type { Element, Root } from "hast"
import { visit } from "unist-util-visit"
import type { QuartzEmitterPlugin, QuartzTransformerPlugin } from "../quartz/plugins/types"
import { write } from "../quartz/plugins/emitters/helpers"
import { FilePath, FullSlug, resolveRelative, slugTag, simplifySlug } from "../quartz/util/path"
import { publishedPages, publishedSlugs, unwrittenPages } from "./site-pages"
import {
  LANGUAGES,
  OTHER_LANGUAGE,
  SITE_LANGUAGE,
  formerAddresses,
  languageFrom,
  languageOf,
  relinked,
} from "./languages"
import { filed } from "./filing"
import { neighbourPage, neighbourUrl, neighbours, type Neighbours } from "./neighbour"

export { LANGUAGES, languageOf }

// A text says its language in frontmatter; the page carries it either way, for <html lang>.
export const PageLanguage: QuartzTransformerPlugin = () => ({
  name: "PageLanguage",
  markdownPlugins(ctx) {
    // Fills the register of languages in this thread: most code asks by slug.
    publishedPages(ctx)
    return [
      () => (_tree, file) => {
        file.data.frontmatter ??= { title: file.stem ?? "" }
        file.data.frontmatter.lang = languageFrom(file.data.frontmatter)
      },
    ]
  },
})

// A wikilink names a note, and Quartz leaves it unresolved when the name sits deeper than the
// link says; match it by path suffix, the shortest address first. A link written to an address
// from the language folders (a drawing keeps such links) leads where that address leads now.
// A link to a text of the other site leaves this one.
export const LanguageLinks: QuartzTransformerPlugin = () => ({
  name: "LanguageLinks",
  htmlPlugins(ctx) {
    const published = publishedSlugs(ctx)
    const former = formerPages(publishedPages(ctx), published)
    const others = neighbours(ctx)
    const unwritten = [...unwrittenPages(ctx).keys()]
    const resolve = (written: string): FullSlug | undefined => {
      const target = filed(written)
      if (published.has(target)) return target as FullSlug
      // A link to a section's page comes out of the stock resolver without its `index`.
      if (published.has(`${target}/index`)) return `${target}/index` as FullSlug
      if (former.has(target)) return former.get(target) as FullSlug
      const shortest = (slugs: Iterable<string>) =>
        [...slugs]
          .filter((slug) => slug === target || slug.endsWith(`/${target}`))
          .sort((a, b) => a.length - b.length)[0] as FullSlug | undefined
      // A text not written yet has a page to lead to, once no published page takes the name.
      return shortest(published) ?? shortest(unwritten)
    }
    return [
      () => (tree: Root, file) => {
        const from = file.data.slug!
        visit(tree, "element", (node: Element) => {
          if (node.tagName !== "a") return
          const target = node.properties?.["data-slug"]
          if (typeof target !== "string") return
          const resolved = resolve(target)
          if (resolved === target) return
          const [, anchor] = String(node.properties.href ?? "").split("#")
          if (!resolved) {
            const page = neighbourPage(target, others)
            if (!page) return
            const classes = [node.properties.className ?? []].flat().filter((c) => c !== "internal")
            node.properties.className = [...classes, "external"] as string[]
            node.properties.href = neighbourUrl(page) + (anchor ? `#${anchor}` : "")
            node.properties.hreflang = OTHER_LANGUAGE
            delete node.properties["data-slug"]
            const gone = simplifySlug(target as FullSlug)
            file.data.links = file.data.links?.filter((link) => link !== gone)
            return
          }
          node.properties["data-slug"] = resolved
          node.properties.href = resolveRelative(from, resolved) + (anchor ? `#${anchor}` : "")
          const [stale, fresh] = [simplifySlug(target as FullSlug), simplifySlug(resolved)]
          file.data.links = relinked(file.data.links, stale, fresh)
        })
      },
    ]
  },
})

// Where each address the site no longer has leads now. The texts lived in a folder per
// language, so every page answers at `ru/<slug>` and `en/<slug>` too; a page that was renamed
// in the move claims its old address in frontmatter `formerly`, and that claim wins.
export function formerPages(
  pages: Map<string, Record<string, unknown>>,
  taken: Set<string>,
): Map<string, string> {
  const former = new Map<string, string>()
  for (const [slug, frontmatter] of pages) {
    for (const old of [frontmatter.formerly ?? []].flat()) {
      if (typeof old === "string" && !taken.has(old)) former.set(old.replace(/\/$/, "/index"), slug)
    }
  }
  // The Russian site is younger than the language folders.
  if (SITE_LANGUAGE !== "en") return former
  // A folder of notes is listed on a page of its own, which the notes do not name.
  const listings = [...pages.keys()].flatMap((slug) =>
    slug
      .split("/")
      .slice(0, -1)
      .map((_, depth, folders) => `${folders.slice(0, depth + 1).join("/")}/index`),
  )
  for (const slug of new Set([...pages.keys(), ...listings])) {
    for (const old of formerAddresses(slug)) {
      if (!taken.has(old) && !former.has(old)) former.set(old, slug)
    }
  }
  return former
}

// The Russian texts were on the English site until December 2026: every address one had there
// leads to it on its own site. `ru/…` is always theirs; another address only while it is free.
export function movedPages(
  pages: Neighbours,
  taken: Set<string>,
  former: Map<string, string>,
): Map<string, string> {
  const moved = new Map<string, string>()
  for (const [slug, frontmatter] of pages) {
    moved.set(`ru/${slug}`, slug)
    for (const old of [slug, `en/${slug}`, ...[frontmatter.formerly ?? []].flat()]) {
      if (typeof old === "string" && !taken.has(old) && !former.has(old)) moved.set(old, slug)
    }
    for (const tag of tagPages(frontmatter)) if (!taken.has(tag)) moved.set(tag, tag)
  }
  return moved
}

const tagPages = (frontmatter: Record<string, unknown>) =>
  [frontmatter.tags ?? []].flat().map((tag) => `tags/${slugTag(String(tag))}`)

export const FormerAddresses: QuartzEmitterPlugin = () => ({
  name: "FormerAddresses",
  async *emit(ctx) {
    const pages = publishedPages(ctx)
    const base = `https://${ctx.cfg.configuration.baseUrl}`
    const published = publishedSlugs(ctx)
    const others = neighbours(ctx)
    const former = formerPages(pages, published)
    const taken = new Set([...published, ...[...pages.values()].flatMap(tagPages)])
    const moved =
      SITE_LANGUAGE === "en" ? movedPages(others, taken, former) : new Map<string, string>()
    for (const old of new Set([...former.keys(), ...moved.keys()])) {
      const away = moved.get(old)
      const slug = away ?? former.get(old)!
      const named = (away ? others : pages).get(slug) ?? {}
      const title = String([named.title ?? named.aliases ?? ""].flat()[0]).replace(
        /[&<>]/g,
        (mark) => `&#${mark.charCodeAt(0)};`,
      )
      const canonical = away ? neighbourUrl(slug) : `${base}/${slug.replace(/(^|\/)index$/, "$1")}`
      const to = away ? canonical : resolveRelative(old as FullSlug, slug as FullSlug)
      yield write({
        ctx,
        slug: old as FullSlug,
        ext: ".html",
        content: `<!DOCTYPE html>
<html lang="${away ? OTHER_LANGUAGE : languageOf(slug)}"><head><meta charset="utf-8"><title>${title}</title>
<link rel="canonical" href="${canonical}"><meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0; url=${to}"></head></html>
`,
      }) as Promise<FilePath>
    }
  },
})
