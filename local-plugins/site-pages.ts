import fs from "node:fs"
import path from "node:path"
import type { BuildCtx } from "../quartz/util/ctx"
import { FilePath, slugifyFilePath } from "../quartz/util/path"
import { frontmatterOf } from "./frontmatter"
import { registerLanguages } from "./languages"
import { classOf } from "./page-class"
import { fromVaultRoot } from "./vault-paths"

type Pages = Map<string, Record<string, unknown>>
type Read = { published: Pages; unwritten: Pages; slugs: Set<string> }

// Keyed by the file list, which a rebuild under --serve replaces on the same context.
const read = new WeakMap<object, Read>()

// Read from disk: a page being parsed cannot see the others, and the stock filter drops every
// draft only after that. Only the frontmatter is kept, so the body of an unwritten text
// reaches nothing that asks here.
function pagesOf(ctx: BuildCtx): Read {
  let pages = read.get(ctx.allFiles)
  if (!pages) {
    pages = { published: new Map(), unwritten: new Map(), slugs: new Set() }
    for (const fp of ctx.allFiles) {
      const slug = slugifyFilePath(fp as FilePath)
      if (!fp.endsWith(".md")) {
        pages.slugs.add(slug)
        continue
      }
      const text = fs.readFileSync(path.join(ctx.argv.directory, fp), "utf8")
      // As the parser sees it: VaultPaths drops the vault folder from links before parsing.
      const frontmatter = frontmatterOf(fromVaultRoot(text))
      const cls = classOf(frontmatter)
      if (cls === "published") pages.published.set(slug, frontmatter!)
      if (cls === "unwritten") pages.unwritten.set(slug, frontmatter!)
    }
    for (const slug of pages.published.keys()) pages.slugs.add(slug)
    registerLanguages(pages.published)
    registerLanguages(pages.unwritten)
    read.set(ctx.allFiles, pages)
  }
  return pages
}

// The notes that will exist on the site, with their frontmatter as written.
export function publishedPages(ctx: BuildCtx): Pages {
  return pagesOf(ctx).published
}

// Pages and files that will exist on the site. ctx.allSlugs is not that: it also holds every
// frontmatter alias as a slug, and drafts.
export function publishedSlugs(ctx: BuildCtx): Set<string> {
  return pagesOf(ctx).slugs
}

// The texts named and not written, with their frontmatter. They are no part of the published
// set: a list, a feed or an index that wants them asks for them here.
export function unwrittenPages(ctx: BuildCtx): Pages {
  return pagesOf(ctx).unwritten
}
