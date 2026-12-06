// A text is written once, in one language, and says which in frontmatter `lang`; without one
// it is English, the language of the site itself.
export const LANGUAGES = ["en", "ru"] as const
export type Language = (typeof LANGUAGES)[number]
export const SITE_LANGUAGE: Language = "en"

export function languageFrom(frontmatter: Record<string, unknown> | undefined): Language {
  return LANGUAGES.find((lang) => lang === frontmatter?.lang) ?? SITE_LANGUAGE
}

// Filled from the notes on disk (publishedPages), since most callers hold a slug, not a page.
const written = new Map<string, Language>()

export function registerLanguages(pages: Iterable<[string, Record<string, unknown>]>) {
  for (const [slug, frontmatter] of pages) written.set(slug, languageFrom(frontmatter))
}

// A page that is no note (a listing, a feed) speaks the site's language. The texts lived in a
// folder per language until December 2026, and an address from then still names its language.
export function languageOf(slug: string | undefined): Language | undefined {
  if (!slug) return undefined
  return written.get(slug) ?? formerLanguage(slug) ?? SITE_LANGUAGE
}

export function formerLanguage(slug: string): Language | undefined {
  const root = slug.split("/")[0]
  return slug.includes("/") ? LANGUAGES.find((lang) => lang === root) : undefined
}

// The addresses a page had under the language folders, one per language.
export function formerAddresses(slug: string): string[] {
  return LANGUAGES.map((lang) => `${lang}/${slug}`)
}

// A note's links after one of them moved to another page, which the note may link to already.
export function relinked<Slug extends string>(
  links: Slug[] | undefined,
  stale: Slug,
  fresh: Slug,
): Slug[] | undefined {
  return links && [...new Set(links.map((link) => (link === stale ? fresh : link)))]
}
