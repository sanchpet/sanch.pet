import type { QuartzTransformerPlugin } from "../quartz/plugins/types"
import type { Language } from "./languages"

// How the owner lays his files out is not how the site is laid out. These folders group the
// texts for him in the vault: `sources/` holds the cards of books and courses with the pages
// that shelve them, `writings/` what he writes, `russian/` the whole of the Russian site. No site
// has them: the build files what they hold into its sections (scripts/filing), so
// `writings/posts/a` is read at `/posts/a`.
export const VAULT_FOLDERS = ["sources/", "writings/", "russian/"] as const

// Which site a file of the texts goes to; the pictures serve both.
export function siteOf(file: string): Language | undefined {
  if (file.startsWith("media/")) return undefined
  return file.startsWith("russian/") ? "ru" : "en"
}

// Where the site has a page, given its place in the vault. A link written there names it so.
export function filed(target: string): string {
  const folder = VAULT_FOLDERS.find((prefix) => target.startsWith(prefix))
  return folder ? target.slice(folder.length) : target
}

// On a page the build filed: when it last changed where the owner keeps it.
export const ORIGINAL_CHANGED = "original_changed"

// A filed page has no history in git at the address it is built from, and the build would
// date it by the head commit.
export const FiledCardDates: QuartzTransformerPlugin = () => ({
  name: "FiledCardDates",
  markdownPlugins() {
    return [
      () => (_tree, file) => {
        const changed = new Date(String(file.data.frontmatter?.[ORIGINAL_CHANGED] ?? ""))
        if (file.data.dates && !isNaN(changed.getTime())) file.data.dates.modified = changed
      },
    ]
  },
})
