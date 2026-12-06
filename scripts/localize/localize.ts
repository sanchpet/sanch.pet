import fs from "node:fs"
import path from "node:path"
import { stringify } from "yaml"
import { frontmatterOf } from "../../local-plugins/frontmatter"
import { isSource } from "../../local-plugins/kinds"
import { LANGUAGES, languageOf, type Language } from "../../local-plugins/languages"
import { ORIGINAL_CHANGED, twinFiles } from "../../local-plugins/twins"

// A catalogue card is one record of a book or a course, so its other-language card is not a
// second file to keep: the card carries the translated words itself, `description_en` beside
// `description`, and the build writes the other card from them.
export function localized(
  frontmatter: Record<string, unknown>,
  lang: Language,
): Record<string, unknown> | undefined {
  const suffix = `_${lang}`
  const words = Object.entries(frontmatter)
    .filter(([key, value]) => key.endsWith(suffix) && key !== suffix && present(value))
    .map(([key, value]) => [key.slice(0, -suffix.length), value])
  if (words.length === 0) return undefined
  // The title and the draft mark hold in any language unless the card says otherwise; what a
  // source is and where the reading stands comes from the original at build (CatalogueTwins).
  const kept = ["type", "aliases", "draft"]
    .filter((key) => present(frontmatter[key]))
    .map((key) => [key, frontmatter[key]])
  return Object.fromEntries([...kept, ...words])
}

const present = (value: unknown) => value !== undefined && value !== null

// The cards to write, by path: a card file that exists is the owner's own and is left alone.
// A written card has no history in git, so it carries the day its original last changed.
export function plan(
  notes: Map<string, string>,
  changed: (file: string) => string | undefined = () => undefined,
): Map<string, string> {
  const cards = new Map<string, string>()
  for (const [file, text] of notes) {
    const frontmatter = frontmatterOf(text)
    if (!frontmatter || !isSource(frontmatter.type)) continue
    for (const twin of twinFiles(file)) {
      if (notes.has(twin)) continue
      const card = localized(frontmatter, languageOf(twin)!)
      if (!card) continue
      const day = changed(file)
      cards.set(twin, `---\n${stringify(day ? { ...card, [ORIGINAL_CHANGED]: day } : card)}---\n`)
    }
  }
  return cards
}

export function localizeTexts(
  root: string,
  changed?: (file: string) => string | undefined,
): Map<string, string> {
  const notes = new Map<string, string>()
  for (const lang of LANGUAGES) {
    const folder = path.join(root, lang)
    if (!fs.existsSync(folder)) continue
    for (const entry of fs.readdirSync(folder, { recursive: true, encoding: "utf8" })) {
      if (!entry.endsWith(".md")) continue
      const file = path.join(lang, entry).split(path.sep).join("/")
      notes.set(file, fs.readFileSync(path.join(root, file), "utf8"))
    }
  }
  const cards = plan(notes, changed)
  for (const [file, text] of cards) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true })
    fs.writeFileSync(path.join(root, file), text)
  }
  return cards
}
