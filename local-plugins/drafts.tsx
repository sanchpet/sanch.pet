import type { QuartzComponent, QuartzComponentConstructor } from "../quartz/components/types"
import { pageResources, renderPage } from "../quartz/components/renderPage"
import type { FullPageLayout } from "../quartz/cfg"
import { localeForLang } from "../quartz/i18n"
import { write } from "../quartz/plugins/emitters/helpers"
import type { QuartzEmitterPlugin } from "../quartz/plugins/types"
import { defaultProcessedContent, type QuartzPluginData } from "../quartz/plugins/vfile"
import type { BuildCtx } from "../quartz/util/ctx"
import {
  FilePath,
  FullSlug,
  pathToRoot,
  resolveRelative,
  slugifyFilePath,
} from "../quartz/util/path"
import { draftsOf, plannedFor, standings, type Draft, type Standing } from "./drafts-index"
import { formatDay } from "./feed-atom"
import { UNWRITTEN_LINK } from "./garden"
import { languageOf, type Language } from "./languages"
import { publishedPages, unwrittenPages } from "./site-pages"

// The page that lists the drafts is a note of the texts with this `type`, as the stream is.
export const DRAFTS_PAGE = "drafts"
export const UNWRITTEN_FIELD = "unwritten"

const UI = {
  en: {
    notice: "Not written yet. The subject is under study.",
    dropped: (day: string) => (day ? `Set aside on ${day}.` : "Set aside."),
    sources: "Sources",
    linked: "Linked from",
    all: "All drafts",
    planned: "Planned",
    aside: "Set aside",
    from: "planned from",
    by: "linked from",
    none: "Nothing is waiting to be written.",
    kinds: { evergreen: "evergreen note", post: "post", note: "note" } as Record<string, string>,
  },
  ru: {
    notice: "Ещё не написано. Предмет изучается.",
    dropped: (day: string) => (day ? `Отложено ${day}.` : "Отложено."),
    sources: "Источники",
    linked: "Ссылаются",
    all: "Все черновики",
    planned: "Задумано",
    aside: "Отложено",
    from: "задумано по",
    by: "ссылаются",
    none: "Ничего не ждёт своей очереди.",
    kinds: { evergreen: "вечнозелёная заметка", post: "пост", note: "заметка" } as Record<
      string,
      string
    >,
  },
}

const uiOf = (slug: string) => UI[languageOf(slug) === "ru" ? "ru" : "en"]
const langOf = (slug: string): Language => (languageOf(slug) === "ru" ? "ru" : "en")

function slugTarget(target: string): string {
  const [file] = target.split("#")
  return slugifyFilePath((file.endsWith(".md") ? file : `${file}.md`) as FilePath)
}

const read = new WeakMap<object, Draft[]>()
export function drafts(ctx: BuildCtx): Draft[] {
  let found = read.get(ctx.allFiles)
  if (!found) {
    const pages = (of: Map<string, Record<string, unknown>>) =>
      [...of].map(([slug, frontmatter]) => ({ slug, frontmatter }))
    found = draftsOf(pages(unwrittenPages(ctx)), pages(publishedPages(ctx)), slugTarget)
    read.set(ctx.allFiles, found)
  }
  return found
}

function standingsOf(ctx: BuildCtx, allFiles: QuartzPluginData[]): Standing[] {
  return standings(
    drafts(ctx),
    allFiles.flatMap((file) =>
      file.slug ? [{ slug: file.slug, type: file.frontmatter?.type, links: file.links ?? [] }] : [],
    ),
  )
}

const titled = (allFiles: QuartzPluginData[]) => {
  const titles = new Map(allFiles.map((file) => [file.slug as string, file.frontmatter?.title]))
  return (slug: string) => titles.get(slug) ?? slug.split("/").pop()!
}

const DraftLink = ({ from, draft }: { from: string; draft: Draft }) => (
  <a
    class={`internal ${UNWRITTEN_LINK}`}
    href={resolveRelative(from as FullSlug, draft.slug as FullSlug)}
  >
    {draft.title}
  </a>
)

// The whole of an unwritten text's page: one line saying what it is, the cards it is planned
// from, the pages that link to it. Its frontmatter is all the build has read of it.
export const UnwrittenBody = (() => {
  const Body: QuartzComponent = ({ fileData, allFiles, ctx }) => {
    const slug = fileData.slug!
    const ui = uiOf(slug)
    const standing = standingsOf(ctx, allFiles).find(({ draft }) => draft.slug === slug)
    if (!standing) return null
    const { draft, linkers } = standing
    const title = titled(allFiles)
    const href = (target: string) => resolveRelative(slug, target as FullSlug)
    const listed = allFiles.some((file) => file.slug === DRAFTS_PAGE)
    return (
      <article class="unwritten-text">
        <p class="unwritten-notice">
          {draft.dropped === undefined
            ? ui.notice
            : ui.dropped(draft.dropped && formatDay(draft.dropped, langOf(slug), "long"))}
        </p>
        {draft.cards.length > 0 && (
          <section class="sources">
            <h2>{ui.sources}</h2>
            <ul>
              {draft.cards.map((card) => (
                <li>
                  <a class="internal" href={href(card)}>
                    {title(card)}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
        {linkers.length > 0 && (
          <section class="sources">
            <h2>{ui.linked}</h2>
            <ul>
              {linkers.map((linker) => (
                <li>
                  <a class="internal" href={href(linker.slug)}>
                    {title(linker.slug)}
                  </a>
                  {ui.kinds[String(linker.type)] && (
                    <span class="sources-meta">{ui.kinds[String(linker.type)]}</span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
        {listed && (
          <p class="unwritten-all">
            <a class="internal" href={href(DRAFTS_PAGE)}>
              {ui.all}
            </a>
          </p>
        )}
      </article>
    )
  }
  Body.css = `
.unwritten-notice {
  margin: 0.75rem 0 2rem;
  font-style: italic;
  font-size: 1.1rem;
  color: var(--darkgray);
}
.unwritten-all {
  font-size: 0.85rem;
}
/* A text not written yet is planned, and what is planned is drawn dashed, as a planned race is. */
a.internal.${UNWRITTEN_LINK} {
  background: none !important;
  padding: 0 !important;
  font-weight: 400 !important;
  text-decoration: underline dashed !important;
  text-decoration-thickness: 1px !important;
  text-underline-offset: 0.22em !important;
  text-decoration-color: color-mix(in srgb, currentColor 70%, transparent) !important;
}
a.internal.${UNWRITTEN_LINK}:hover {
  text-decoration-color: currentColor !important;
}
`
  return Body
}) satisfies QuartzComponentConstructor

// Under the note with `type: drafts`: every unwritten text by what points at it, then those
// set aside.
export const DraftList = (() => {
  const List: QuartzComponent = ({ fileData, allFiles, ctx }) => {
    const slug = fileData.slug
    if (fileData.frontmatter?.type !== DRAFTS_PAGE || !slug) return null
    const ui = uiOf(slug)
    const all = standingsOf(ctx, allFiles)
    const waiting = all.filter(({ draft }) => draft.dropped === undefined)
    const aside = all.filter(({ draft }) => draft.dropped !== undefined)
    const title = titled(allFiles)
    const link = (target: string) => (
      <a class="internal" href={resolveRelative(slug, target as FullSlug)}>
        {title(target)}
      </a>
    )
    const listed = (targets: string[]) =>
      targets.flatMap((target, at) => (at ? [", ", link(target)] : [link(target)]))
    return (
      <>
        {waiting.length === 0 && <p class="drafts-none">{ui.none}</p>}
        {waiting.length > 0 && (
          <section class="sources drafts">
            <ol>
              {waiting.map(({ draft, rank, linkers }) => (
                <li>
                  <DraftLink from={slug} draft={draft} />
                  <span class="sources-meta drafts-rank">{rank}</span>
                  {draft.cards.length + linkers.length > 0 && (
                    <p class="drafts-why">
                      {draft.cards.length > 0 && (
                        <span>
                          {ui.from} {listed(draft.cards)}
                        </span>
                      )}
                      {linkers.length > 0 && (
                        <span>
                          {ui.by} {listed(linkers.map((linker) => linker.slug))}
                        </span>
                      )}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </section>
        )}
        {aside.length > 0 && (
          <section class="sources drafts">
            <h2>{ui.aside}</h2>
            <ul>
              {aside.map(({ draft }) => (
                <li>
                  <DraftLink from={slug} draft={draft} />
                  {draft.dropped && (
                    <span class="sources-meta">
                      <time datetime={draft.dropped}>
                        {formatDay(draft.dropped, langOf(slug), "long")}
                      </time>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
      </>
    )
  }
  List.css = `
.sources.drafts ol {
  list-style: none;
  padding-left: 0;
}
.sources.drafts li {
  margin: 0.7rem 0;
}
.drafts-why a.internal {
  background: none;
  padding: 0;
  font-weight: 400;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.18em;
  text-decoration-color: color-mix(in srgb, currentColor 45%, transparent);
}
.drafts-why a.internal:hover {
  text-decoration-color: currentColor;
}
.drafts-rank {
  font-variant-numeric: tabular-nums;
}
.drafts-why {
  margin: 0.1rem 0 0;
  font-size: 0.85rem;
  color: var(--gray);
}
.drafts-why span + span::before {
  content: " · ";
}
.drafts-none {
  color: var(--gray);
}
`
  return List
}) satisfies QuartzComponentConstructor

// Under a source card: the texts planned from it and not written yet.
export const PlannedTexts = (() => {
  const Planned: QuartzComponent = ({ fileData, ctx }) => {
    const slug = fileData.slug
    if (!slug) return null
    const planned = plannedFor(slug, drafts(ctx))
    if (planned.length === 0) return null
    return (
      <section class="sources">
        <h2>{uiOf(slug).planned}</h2>
        <ul>
          {planned.map((draft) => (
            <li>
              <DraftLink from={slug} draft={draft} />
            </li>
          ))}
        </ul>
      </section>
    )
  }
  return Planned
}) satisfies QuartzComponentConstructor

const NOINDEX = '<meta name="robots" content="noindex"/>'

// A page for each unwritten text. The stock filter has dropped every draft before the
// emitters run, so no list, feed or index holds one; this emitter alone brings them back, and
// from their frontmatter only, so there is no body to leak.
export const UnwrittenTexts: QuartzEmitterPlugin<{ layout: FullPageLayout }> = (opts) => {
  const layout = opts!.layout
  const emit = async function* (
    ctx: BuildCtx,
    content: Parameters<NonNullable<ReturnType<QuartzEmitterPlugin>["emit"]>>[1],
    resources: Parameters<NonNullable<ReturnType<QuartzEmitterPlugin>["emit"]>>[2],
  ) {
    const allFiles = content.map(([, file]) => file.data)
    const site = ctx.cfg.configuration
    for (const draft of drafts(ctx)) {
      const slug = draft.slug as FullSlug
      const frontmatter = unwrittenPages(ctx).get(slug)!
      const [tree, file] = defaultProcessedContent({
        slug,
        relativePath: `${slug}.md` as FilePath,
        frontmatter: {
          title: draft.title,
          tags: [],
          ...(typeof frontmatter.lang === "string" ? { lang: frontmatter.lang } : {}),
          [UNWRITTEN_FIELD]: true,
        },
        text: "",
        description: "",
      })
      const locale = localeForLang(frontmatter.lang, site.locale)
      const cfg = locale === site.locale ? site : { ...site, locale }
      const externalResources = pageResources(pathToRoot(slug), resources, ctx)
      const page = renderPage(
        cfg,
        slug,
        { ctx, fileData: file.data, externalResources, cfg, children: [], tree, allFiles },
        layout,
        externalResources,
      )
      if (!page.includes("<head>")) throw new Error("garden: no head to mark a draft noindex in")
      yield write({ ctx, slug, ext: ".html", content: page.replace("<head>", `<head>${NOINDEX}`) })
    }
  }
  return {
    name: "UnwrittenTexts",
    getQuartzComponents: () => [layout.pageBody],
    emit,
    partialEmit: emit,
  }
}
