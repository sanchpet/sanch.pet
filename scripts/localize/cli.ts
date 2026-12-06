import { execFileSync } from "node:child_process"
import { localizeTexts } from "./localize"

// npx tsx scripts/localize/cli.ts content — before `quartz build -d content`, after the prints
// (they want a clean checkout). It adds files to the build's checkout, never to the texts.
const root = process.argv[2]
if (!root) throw new Error("usage: cli.ts <texts checkout>")
// A checkout without history (or a file not yet committed) leaves the card dated by the build.
const changed = (file: string) => {
  try {
    const day = execFileSync("git", ["-C", root, "log", "-1", "--format=%cI", "--", file], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    })
    return day.trim() || undefined
  } catch {
    return undefined
  }
}
const cards = localizeTexts(root, changed)
console.log(`Localized: ${cards.size} catalogue cards written from their originals.`)
