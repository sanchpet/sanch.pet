// One engine, two sites: the English one at the apex and a small Russian one beside it. `SITE`
// says which of them a build makes; a text belongs to the site of its language.
export const LANGUAGES = ["en", "ru"] as const
export type Language = (typeof LANGUAGES)[number]
export const HOSTS: Record<Language, string> = { en: "sanch.pet", ru: "ru.sanch.pet" }
export const SITE_LANGUAGE: Language = siteFrom(process.env.SITE)
export const OTHER_LANGUAGE: Language = SITE_LANGUAGE === "en" ? "ru" : "en"

// A misspelt site stops the build: built as the other one, it would be published in its place.
export function siteFrom(value: string | undefined): Language {
  if (!value) return "en"
  const site = LANGUAGES.find((lang) => lang === value)
  if (!site)
    throw new Error(`garden: SITE is ${JSON.stringify(value)}, not ${LANGUAGES.join(" or ")}`)
  return site
}

// A text is written once, in one language, and says which in frontmatter `lang`; without one it
// is in the language of the site.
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
