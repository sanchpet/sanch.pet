import fs from "node:fs"
import path from "node:path"
import { ORIGINAL_CHANGED } from "../../local-plugins/twins"

// The texts keep a source (a book, a course) once, under sources/<section>/, outside the
// language folders: it is a record, not a text in a language. The site's catalogue is English,
// so the build files each card under en/<section>/, where the pages and shelves expect it.
const SOURCES_FOLDER = "sources/"
const SOURCES_LANGUAGE = "en"

export function plan(files: string[]): { moves: Map<string, string>; taken: string[] } {
  const all = new Set(files)
  const moves = new Map<string, string>()
  const taken: string[] = []
  for (const file of files) {
    if (!file.startsWith(SOURCES_FOLDER)) continue
    const to = `${SOURCES_LANGUAGE}/${file.slice(SOURCES_FOLDER.length)}`
    if (all.has(to)) taken.push(to)
    else moves.set(file, to)
  }
  return { moves, taken }
}

// A moved card has no history in git at its new path, and the build would date it by the
// head commit: it carries the day it last changed instead.
export function stamped(text: string, changed: string | undefined): string {
  if (!changed || !text.startsWith("---\n")) return text
  const end = text.indexOf("\n---", 3)
  if (end === -1) return text
  return `${text.slice(0, end)}\n${ORIGINAL_CHANGED}: "${changed}"${text.slice(end)}`
}

export function fileSources(
  root: string,
  changed: (file: string) => string | undefined = () => undefined,
): Map<string, string> {
  const files = fs
    .readdirSync(root, { recursive: true, encoding: "utf8" })
    .filter((entry) => !entry.startsWith(".git") && fs.statSync(path.join(root, entry)).isFile())
    .map((entry) => entry.split(path.sep).join("/"))
  const { moves, taken } = plan(files)
  if (taken.length > 0) {
    throw new Error(`a source has one card, but these exist already: ${taken.join(", ")}`)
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
