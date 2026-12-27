import type { QuartzComponent, QuartzComponentConstructor } from "../quartz/components/types"
import { FullSlug, resolveRelative } from "../quartz/util/path"
import { publishedSlugs } from "./site-pages"
import { feedSlug } from "./feed-atom"
import { HOSTS, OTHER_LANGUAGE, languageOf, type Language } from "./languages"
import { neighbours } from "./neighbour"

const COLOPHON: Record<Language, string> = {
  ru: "колофон",
  en: "colophon",
}
const DRAFTS: Record<Language, string> = {
  ru: "черновики",
  en: "drafts",
}
const GITHUB = "https://github.com/sanchpet"
const BLUESKY = "https://bsky.app/profile/sanch.pet"
const ORCID = "https://orcid.org/0009-0005-9249-4814"
// The texts' licence; the engine's code is MIT, in its own repository.
const LICENCE = (lang: Language) => `https://creativecommons.org/licenses/by/4.0/deed.${lang}`

// The last line under every page, written in the margin like the labels of blocks: the
// colophon in the page's language once it is out, the list of drafts once there is one, the owner's GitHub, Bluesky and ORCID,
// the feed, the texts' licence and the other site.
export const SiteFooter = (() => {
  const Footer: QuartzComponent = ({ fileData, ctx }) => {
    const slug = fileData.slug as FullSlug
    const lang = languageOf(slug)
    if (!lang) return null
    const colophon = "colophon" as FullSlug
    const showColophon = slug !== colophon && publishedSlugs(ctx).has(colophon)
    const drafts = "drafts" as FullSlug
    const showDrafts = slug !== drafts && publishedSlugs(ctx).has(drafts)
    return (
      <p class="site-footer">
        {showColophon && (
          <a class="internal" href={resolveRelative(slug, colophon)}>
            {COLOPHON[lang]}
          </a>
        )}
        {showDrafts && (
          <a class="internal" href={resolveRelative(slug, drafts)}>
            {DRAFTS[lang]}
          </a>
        )}
        <a class="external" href={GITHUB} rel="me">
          github
        </a>
        <a class="external" href={BLUESKY} rel="me">
          bluesky
        </a>
        <a class="external" href={ORCID} rel="me">
          orcid
        </a>
        <a href={`/${feedSlug(lang)}.xml`} type="application/atom+xml" data-router-ignore>
          rss
        </a>
        <a class="external" href={LICENCE(lang)} rel="license">
          cc by
        </a>
        {neighbours(ctx).has("index") && (
          <a class="external" href={`https://${HOSTS[OTHER_LANGUAGE]}/`} hreflang={OTHER_LANGUAGE}>
            {OTHER_LANGUAGE}
          </a>
        )}
      </p>
    )
  }

  Footer.css = `
.site-footer {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem 1.4rem;
  margin: 0 0 1.5rem;
  font-family: "Caveat", cursive;
  font-weight: 700;
  font-size: 1.15rem;
}
/* Straight under the page's closing rule, the line sits close to it. */
.center > hr:has(+ .page-footer > .site-footer:first-child) {
  margin-bottom: 0.5rem;
}
.page-footer:has(> .site-footer:first-child) {
  margin-top: 0;
}
.site-footer a {
  font-weight: 700;
  color: var(--gray);
  background-color: transparent !important;
  padding: 0 !important;
}
.site-footer a:hover {
  color: var(--tertiary);
}
`
  return Footer
}) satisfies QuartzComponentConstructor
