import type { QuartzTransformerPlugin } from "../quartz/plugins/types"

// The texts keep the cards of books and courses, and the pages that shelve them, under this
// folder; the build files them into their sections (scripts/sources), so the site has no such
// folder.
export const SOURCES_FOLDER = "sources/"

// Where the site has a page that a link written in the vault places under sources/.
export const filed = (target: string) =>
  target.startsWith(SOURCES_FOLDER) ? target.slice(SOURCES_FOLDER.length) : target

// On a page the build filed from sources/: when it last changed there.
export const ORIGINAL_CHANGED = "original_changed"

// A filed card has no history in git at the address it is built from, and the build would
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
