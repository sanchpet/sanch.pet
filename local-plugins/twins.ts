import type { QuartzTransformerPlugin } from "../quartz/plugins/types"

// On a card the build filed from sources/ (scripts/sources): when it last changed there.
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
