import { execFileSync } from "node:child_process"
import { fileSources } from "./sources"

// npx tsx scripts/sources/cli.ts content — before `quartz build -d content`, after the prints
// (they want a clean checkout). It moves files in the build's checkout, never in the texts.
const root = process.argv[2]
if (!root) throw new Error("usage: cli.ts <texts checkout>")
// A checkout without history (or a card not yet committed) leaves the card dated by the build.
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
const moves = fileSources(root, changed)
console.log(`Sources: ${moves.size} files filed into their sections.`)
