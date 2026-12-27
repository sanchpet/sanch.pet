import { isDraft } from "./frontmatter"

// What a note among the texts is to the site, decided by its frontmatter alone. A published
// note is a page. An unwritten one is a text its author has named and not written yet (a post
// or an evergreen note with `draft: true`): the site shows its title and what links to it,
// never its body (local-plugins/drafts.tsx). Anything else stays out; a note whose frontmatter
// cannot be read may be a draft, so it stays out too.
export type PageClass = "published" | "unwritten" | "private"

const UNWRITTEN_TYPES: readonly unknown[] = ["post", "evergreen"]

export function classOf(frontmatter: Record<string, unknown> | undefined): PageClass {
  if (!frontmatter) return "private"
  if (!isDraft(frontmatter)) return "published"
  return UNWRITTEN_TYPES.includes(frontmatter.type) ? "unwritten" : "private"
}
