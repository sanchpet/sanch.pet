import fs from "node:fs"
import path from "node:path"
import { ORIGINAL_CHANGED, filed, siteOf } from "../../local-plugins/filing"
import { frontmatterOf } from "../../local-plugins/frontmatter"
import { classOf } from "../../local-plugins/page-class"
import type { Language } from "../../local-plugins/languages"
import { NEIGHBOUR_FIELDS, NEIGHBOUR_FILE } from "../../local-plugins/neighbour"
import { slugifyFilePath, type FilePath } from "../../quartz/util/path"

// The folders the owner groups his texts by in the vault are not on the site: the build
// files what they hold into the site's sections, `sources/library/x` under `library/x` and
// `writings/posts/a` under `posts/a`. The texts of both sites are in one repository, so it
// also leaves the checkout with the texts of one, and a register of the other's pages.

export function plan(files: string[]): { moves: Map<string, string>; taken: string[] } {
  const all = new Set(files)
  const moves = new Map<string, string>()
  const taken: string[] = []
  for (const file of files) {
    const to = filed(file)
    if (to === file) continue
    if (all.has(to)) taken.push(to)
    else moves.set(file, to)
  }
  return { moves, taken }
}

// A moved page has no history in git at its new path, and the build would date it by the
// head commit: it carries the day it last changed instead.
export function stamped(text: string, changed: string | undefined): string {
  if (!changed || !text.startsWith("---\n")) return text
  const end = text.indexOf("\n---", 3)
  if (end === -1) return text
  return `${text.slice(0, end)}\n${ORIGINAL_CHANGED}: "${changed}"${text.slice(end)}`
}

// Address → what a link to the page needs, for every page the other site publishes.
export function register(root: string, files: string[]): Record<string, Record<string, unknown>> {
  const pages: [string, Record<string, unknown>][] = []
  for (const file of files) {
    const to = filed(file)
    if (!to.endsWith(".md") || to.endsWith(".excalidraw.md")) continue
    if (to === "site.md" || to === "README.md") continue
    const frontmatter = frontmatterOf(fs.readFileSync(path.join(root, file), "utf8"))
    if (!frontmatter || classOf(frontmatter) !== "published") continue
    const kept = NEIGHBOUR_FIELDS.filter((field) => frontmatter[field] != null)
    pages.push([
      slugifyFilePath(to as FilePath),
      Object.fromEntries(kept.map((field) => [field, frontmatter[field]])),
    ])
  }
  return Object.fromEntries(pages.sort(([a], [b]) => (a < b ? -1 : 1)))
}

export function fileTexts(
  root: string,
  changed: (file: string) => string | undefined = () => undefined,
  site: Language = "en",
): Map<string, string> {
  const files = fs
    .readdirSync(root, { recursive: true, encoding: "utf8" })
    .filter((entry) => !entry.startsWith(".git") && fs.statSync(path.join(root, entry)).isFile())
    .map((entry) => entry.split(path.sep).join("/"))
    .filter((file) => file !== NEIGHBOUR_FILE)
  const others = files.filter((file) => (siteOf(file) ?? site) !== site)
  const { moves, taken } = plan(files.filter((file) => !others.includes(file)))
  if (taken.length > 0) {
    throw new Error(`these pages exist on the site already: ${taken.join(", ")}`)
  }
  const pages = register(root, others)
  for (const file of others) fs.rmSync(path.join(root, file))
  for (const [from, to] of moves) {
    fs.mkdirSync(path.dirname(path.join(root, to)), { recursive: true })
    if (from.endsWith(".md")) {
      const text = fs.readFileSync(path.join(root, from), "utf8")
      fs.writeFileSync(path.join(root, to), stamped(text, changed(from)))
      fs.rmSync(path.join(root, from))
    } else {
      fs.renameSync(path.join(root, from), path.join(root, to))
    }
  }
  fs.writeFileSync(path.join(root, NEIGHBOUR_FILE), JSON.stringify(pages))
  return moves
}
