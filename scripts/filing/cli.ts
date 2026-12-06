import { execFileSync } from "node:child_process"
import { fileTexts } from "./filing"

// npx tsx scripts/filing/cli.ts content — before `quartz build -d content`, after the prints
// (they want a clean checkout). It moves files in the build's checkout, never in the texts.
const root = process.argv[2]
if (!root) throw new Error("usage: cli.ts <texts checkout>")
// A checkout without history (or a page not yet committed) leaves the page dated by the build.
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
const moves = fileTexts(root, changed)
console.log(`Filed: ${moves.size} files into the site's sections.`)
