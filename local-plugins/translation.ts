import type { Language } from "./languages"

// `translation` sits on the translated page only: `machine` is the AI's translation the owner has
// not edited, `edited` one he has. Without it the page is his own text. A translation of a text
// that is on the site names it in `original`, as a link or a note name.
export const TRANSLATIONS = ["machine", "edited"] as const
export type Translation = (typeof TRANSLATIONS)[number]

export function translationOf(value: unknown): Translation | undefined {
  return TRANSLATIONS.find((kind) => kind === value)
}

// Keyed by the language of the translated page; with two languages the original is the other one.
const MARK: Record<Language, Record<Translation | "original" | "see", string>> = {
  ru: {
    machine: "Машинный перевод с английского, я его ещё не вычитывал",
    edited: "Переведено с английского с помощью ИИ, вычитано мной",
    original: "оригинал",
    see: "см. оригинал",
  },
  en: {
    machine: "Machine-translated from Russian, not yet edited by me",
    edited: "Translated from Russian with AI, edited by me",
    original: "original",
    see: "see original",
  },
}

// The sentence is the owner's to word: a `## translation machine` / `## translation edited` section
// of `<lang>/site.md` replaces the engine's own, as the feed note does.
export function markOf(lang: Language, kind: Translation, own?: string) {
  const words = MARK[lang]
  return {
    text: own?.trim() || words[kind],
    original: words.original,
    see: words.see,
  }
}

// The home page is the owner's own text: it never carries the mark.
export function isHome(slug: string): boolean {
  return slug === "index"
}

// The published page the translation says it was made from, if it is on the site.
export function originalOf(original: unknown, published: Set<string>): string | undefined {
  if (typeof original !== "string") return undefined
  const name = original
    .replace(/^\s*\[\[|\]\]\s*$/g, "")
    .split(/[|#]/)[0]
    .trim()
  if (!name) return undefined
  if (published.has(name)) return name
  const matches = [...published].filter((slug) => slug.endsWith(`/${name}`))
  return matches.sort((a, b) => a.length - b.length)[0]
}

// The feed's text has no links: the line names the original by its address.
export function feedLine(
  lang: Language,
  kind: Translation,
  originalUrl?: string,
  own?: string,
): string {
  const { text, original } = markOf(lang, kind, own)
  const sentence = /[.!?…]$/.test(text) ? text : `${text}.`
  return originalUrl ? `${sentence} ${capital(original)}: ${originalUrl}` : sentence
}

const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1)

// For the build log: a value the engine does not know, or an original that is not on the site.
export function translationProblems(
  pages: { slug: string; frontmatter: Record<string, unknown> }[],
  others: Iterable<string> = [],
): string[] {
  const slugs = new Set([...pages.map((page) => page.slug), ...others])
  return pages.flatMap(({ slug, frontmatter: { translation, original } }) => {
    if (translation === undefined || translation === null) return []
    if (!translationOf(translation)) {
      return [`${slug}: unknown translation ${JSON.stringify(translation)}, no mark shown`]
    }
    if (isHome(slug)) return [`${slug}: the home page is the owner's own text, no mark shown`]
    if (original !== undefined && original !== null && !originalOf(original, slugs)) {
      return [`${slug}: original ${JSON.stringify(original)} is not on the site, no link shown`]
    }
    return []
  })
}
