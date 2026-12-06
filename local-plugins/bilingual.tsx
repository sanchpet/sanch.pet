import type { Element, Root } from "hast"
import { visit } from "unist-util-visit"
import type { QuartzComponent, QuartzComponentConstructor } from "../quartz/components/types"
import type { QuartzEmitterPlugin, QuartzTransformerPlugin } from "../quartz/plugins/types"
import { write } from "../quartz/plugins/emitters/helpers"
import { FilePath, FullSlug, resolveRelative, simplifySlug } from "../quartz/util/path"
import { publishedPages, publishedSlugs } from "./garden"
import { LANGUAGES, formerAddresses, languageFrom, languageOf, relinked } from "./languages"
import { plainText, siteText } from "./site-texts"
import { filed } from "./filing"
// @ts-ignore
import script from "./russian-toggle.inline"
// @ts-ignore
import headScript from "./russian-head.inline"

export { LANGUAGES, languageOf }

// A text says its language in frontmatter; the page carries it either way, for <html lang>.
export const PageLanguage: QuartzTransformerPlugin = () => ({
  name: "PageLanguage",
  markdownPlugins(ctx) {
    // Fills the register of languages in this thread: most code asks by slug.
    publishedPages(ctx)
    return [
      () => (_tree, file) => {
        file.data.frontmatter ??= { title: file.stem ?? "" }
        file.data.frontmatter.lang = languageFrom(file.data.frontmatter)
      },
    ]
  },
})

// A wikilink names a note, and Quartz leaves it unresolved when the name sits deeper than the
// link says; match it by path suffix, the shortest address first. A link written to an address
// from the language folders (a drawing keeps such links) leads where that address leads now.
export const LanguageLinks: QuartzTransformerPlugin = () => ({
  name: "LanguageLinks",
  htmlPlugins(ctx) {
    const published = publishedSlugs(ctx)
    const former = formerPages(publishedPages(ctx), published)
    const resolve = (written: string): FullSlug | undefined => {
      const target = filed(written)
      if (published.has(target)) return target as FullSlug
      // A link to a section's page comes out of the stock resolver without its `index`.
      if (published.has(`${target}/index`)) return `${target}/index` as FullSlug
      if (former.has(target)) return former.get(target) as FullSlug
      const matches = [...published].filter((slug) => slug.endsWith(`/${target}`))
      return matches.sort((a, b) => a.length - b.length)[0] as FullSlug | undefined
    }
    return [
      () => (tree: Root, file) => {
        const from = file.data.slug!
        visit(tree, "element", (node: Element) => {
          if (node.tagName !== "a") return
          const target = node.properties?.["data-slug"]
          if (typeof target !== "string") return
          const resolved = resolve(target)
          if (!resolved || resolved === target) return
          const [, anchor] = String(node.properties.href ?? "").split("#")
          node.properties["data-slug"] = resolved
          node.properties.href = resolveRelative(from, resolved) + (anchor ? `#${anchor}` : "")
          const [stale, fresh] = [simplifySlug(target as FullSlug), simplifySlug(resolved)]
          file.data.links = relinked(file.data.links, stale, fresh)
        })
      },
    ]
  },
})

// Where each address the site no longer has leads now. The texts lived in a folder per
// language, so every page answers at `ru/<slug>` and `en/<slug>` too; a page that was renamed
// in the move claims its old address in frontmatter `formerly`, and that claim wins.
export function formerPages(
  pages: Map<string, Record<string, unknown>>,
  taken: Set<string>,
): Map<string, string> {
  const former = new Map<string, string>()
  for (const [slug, frontmatter] of pages) {
    for (const old of [frontmatter.formerly ?? []].flat()) {
      if (typeof old === "string" && !taken.has(old)) former.set(old.replace(/\/$/, "/index"), slug)
    }
  }
  // A folder of notes is listed on a page of its own, which the notes do not name.
  const listings = [...pages.keys()].flatMap((slug) =>
    slug
      .split("/")
      .slice(0, -1)
      .map((_, depth, folders) => `${folders.slice(0, depth + 1).join("/")}/index`),
  )
  for (const slug of new Set([...pages.keys(), ...listings])) {
    for (const old of formerAddresses(slug)) {
      if (!taken.has(old) && !former.has(old)) former.set(old, slug)
    }
  }
  return former
}

export const FormerAddresses: QuartzEmitterPlugin = () => ({
  name: "FormerAddresses",
  async *emit(ctx) {
    const pages = publishedPages(ctx)
    const base = `https://${ctx.cfg.configuration.baseUrl}`
    for (const [old, slug] of formerPages(pages, publishedSlugs(ctx))) {
      const named = pages.get(slug) ?? {}
      const title = String([named.title ?? named.aliases ?? ""].flat()[0]).replace(
        /[&<>]/g,
        (mark) => `&#${mark.charCodeAt(0)};`,
      )
      yield write({
        ctx,
        slug: old as FullSlug,
        ext: ".html",
        content: `<!DOCTYPE html>
<html lang="${languageOf(slug)}"><head><meta charset="utf-8"><title>${title}</title>
<link rel="canonical" href="${base}/${slug.replace(/(^|\/)index$/, "$1")}"><meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0; url=${resolveRelative(old as FullSlug, slug as FullSlug)}"></head></html>
`,
      }) as Promise<FilePath>
    }
  },
})

const TOGGLE = {
  label: "RU",
  name: "Russian texts",
  note: "Some texts here are written in Russian. They stay out of the lists until you turn them on.",
}

// The site is English; the texts written in Russian are listed only for a reader who asks,
// as on linusakesson.net. One option at the top right, filled while Russian is shown.
export const RussianToggle = (() => {
  const Toggle: QuartzComponent = ({ ctx }) => {
    const own = siteText(ctx.argv.directory, "en", "russian")
    return (
      <nav class="language-switch" aria-label="Languages">
        <span class="language-option">
          <button type="button" class="russian-toggle" aria-pressed="false" lang="en">
            {TOGGLE.label}
          </button>
          <span class="language-note" role="tooltip" lang="en">
            <strong>{TOGGLE.name}</strong>
            <span>{own ? plainText(own) : TOGGLE.note}</span>
          </span>
        </span>
      </nav>
    )
  }

  Toggle.beforeDOMLoaded = headScript
  Toggle.afterDOMLoaded = script
  Toggle.css = `
.language-switch {
  display: flex;
  gap: 0.25rem;
  justify-content: flex-end;
  font-size: 0.85rem;
  font-family: var(--headerFont);
}
.language-option {
  position: relative;
}
.language-option > :first-child {
  padding: 0.1rem 0.45rem;
  border-radius: 4px;
  text-decoration: none;
}
.language-switch .active {
  color: var(--light);
  background: var(--secondary);
}
.language-switch a {
  color: var(--darkgray);
  background: transparent;
}
.language-switch a:hover {
  color: var(--secondary);
}
.language-switch a.missing {
  opacity: 0.5;
}
.language-note {
  position: absolute;
  top: calc(100% + 0.5rem);
  right: 0;
  z-index: 10;
  width: max-content;
  max-width: min(24rem, 80vw);
  padding: 0.6rem 0.8rem;
  border: 1px solid var(--lightgray);
  border-radius: 6px;
  background: var(--light);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
  color: var(--darkgray);
  font-family: var(--bodyFont);
  font-size: 0.85rem;
  line-height: 1.5;
  text-align: left;
  white-space: normal;
  /* Out of layout until shown: a hidden note is still laid out, so an English page would fetch the
     Cyrillic Literata for its Russian note on every load. */
  display: none;
  opacity: 0;
  transition:
    opacity 0.12s ease,
    display 0.12s allow-discrete;
}
.language-note strong {
  display: block;
  color: var(--dark);
}
.language-note strong + span {
  display: block;
  margin-top: 0.3rem;
}
/* Touch screens have no hover: a tap switches the language, and a sticky note would cover the page. */
@media (hover: hover) {
  .language-option:hover .language-note {
    display: block;
    opacity: 1;
    transition-delay: 0.15s;
  }
}
/* Keyboard focus only: a tap also focuses the link and would pin the note open. */
.language-option:has(:focus-visible) .language-note {
  display: block;
  opacity: 1;
}
@starting-style {
  .language-option .language-note {
    opacity: 0;
  }
}

.russian-toggle {
  border: 0;
  font: inherit;
  color: var(--darkgray);
  background: transparent;
  cursor: pointer;
}
.russian-toggle:hover {
  color: var(--secondary);
}
.russian-toggle[aria-pressed="true"] {
  color: var(--light);
  background: var(--secondary);
}
/* A Russian text in a list: out of the page until the reader turns Russian on. */
html:not([data-russian]) [data-text-lang="ru"] {
  display: none;
}
/* A year of the stream that holds nothing else goes with them. */
html:not([data-russian]) .stream-list:not(:has(> li:not([data-text-lang="ru"]))),
html:not([data-russian]) .stream-year:has(+ .stream-list:not(:has(> li:not([data-text-lang="ru"])))) {
  display: none;
}
/* The stream says that Russian texts are hidden only while they are. */
html[data-russian] .stream-russian {
  display: none;
}
`
  return Toggle
}) satisfies QuartzComponentConstructor
