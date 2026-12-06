import fs from "node:fs"
import path from "node:path"
import { ORIGINAL_CHANGED, filed } from "../../local-plugins/filing"

// The folders the owner groups his texts by in the vault are not on the site: the build
// files what they hold into the site's sections, `sources/library/x` under `library/x` and
// `writings/posts/a` under `posts/a`.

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

export function fileTexts(
  root: string,
  changed: (file: string) => string | undefined = () => undefined,
): Map<string, string> {
  const files = fs
    .readdirSync(root, { recursive: true, encoding: "utf8" })
    .filter((entry) => !entry.startsWith(".git") && fs.statSync(path.join(root, entry)).isFile())
    .map((entry) => entry.split(path.sep).join("/"))
  const { moves, taken } = plan(files)
  if (taken.length > 0) {
    throw new Error(`these pages exist on the site already: ${taken.join(", ")}`)
  }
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
  return moves
}
