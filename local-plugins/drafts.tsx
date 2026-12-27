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
import {
  draftsOf,
  placesByTitle,
  standings,
  tagsAmong,
  type Draft,
  type Standing,
} from "./drafts-index"
import { formatDay } from "./feed-atom"
import { UNWRITTEN_LINK } from "./garden"
import { seeded, wobble } from "./hand"
import { languageOf, type Language } from "./languages"
import { publishedPages, unwrittenPages } from "./site-pages"

// Ids and classes the list's own style sheet is written against.
const BY_TITLE = "drafts-by-title"
const TAG_CHOICE = "drafts-tag-"
const TAGGED = "drafts-has-"

// DESIGN.md, marker-orange.
const MARKER_ORANGE = "#E0661A"

// The page that lists the drafts is a note of the texts with this `type`, as the stream is.
export const DRAFTS_PAGE = "drafts"
export const UNWRITTEN_FIELD = "unwritten"

const UI = {
  en: {
    stamp: {
      head: "Research in progress",
      main: "Subject under study",
      foot: "Access restricted. Findings are withheld until the text is written.",
    },
    shelved: {
      head: "Research suspended",
      main: "Subject set aside",
      foot: (day: string) =>
        day ? `Set aside on ${day}. The file is retained.` : "The file is retained.",
    },
    file: "File",
    sources: "Sources",
    linked: "Linked from",
    all: "All drafts",
    aside: "Set aside",
    from: "planned from",
    by: "linked from",
    none: "Nothing is waiting to be written.",
    order: "Order",
    byRank: "by rank",
    byTitle: "by title",
    tag: "Tag",
    anyTag: "all",
    kinds: { evergreen: "evergreen note", post: "post", note: "note" } as Record<string, string>,
  },
  ru: {
    stamp: {
      head: "Исследование ведётся",
      main: "Предмет изучается",
      foot: "Доступ ограничен. Результаты не выдаются, пока текст не написан.",
    },
    shelved: {
      head: "Исследование приостановлено",
      main: "Предмет отложен",
      foot: (day: string) => (day ? `Отложено ${day}. Дело сохранено.` : "Дело сохранено."),
    },
    file: "Дело",
    sources: "Источники",
    linked: "Ссылаются",
    all: "Все черновики",
    aside: "Отложено",
    from: "задумано по",
    by: "ссылаются",
    none: "Ничего не ждёт своей очереди.",
    order: "Порядок",
    byRank: "по рангу",
    byTitle: "по названию",
    tag: "Тег",
    anyTag: "все",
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

// The frame of the stamp, drawn once: two uneven rectangles, stretched to whatever the words take.
const FRAME = (() => {
  const rnd = seeded(188)
  const box = (inset: number, amp: number) => {
    const [l, t, r, b] = [inset, inset, 600 - inset, 160 - inset]
    const corners: [number, number][] = [
      [l, t],
      [r, t],
      [r, b],
      [l, b],
    ]
    return (
      corners.map((from, at) => wobble(rnd, from, corners[(at + 1) % 4], amp, at === 0)).join("") +
      "Z"
    )
  }
  return { outer: box(4, 1.6), inner: box(13, 0.9) }
})()

// What stands on the page of a text not written yet: a document-control stamp, as a research
// archive marks a file it does not give out. The words are text; only the frame is drawn.
const Stamp = (props: {
  head: string
  main: string
  foot: string
  file: string
  label: string
  shelved?: boolean
}) => (
  <div class={`unwritten-stamp${props.shelved ? " is-shelved" : ""}`}>
    <svg
      class="unwritten-stamp-frame"
      viewBox="0 0 600 160"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <path d={FRAME.outer} class="unwritten-stamp-outer" />
      <path d={FRAME.inner} class="unwritten-stamp-inner" />
    </svg>
    <p class="unwritten-stamp-head">
      <span>{props.head}</span>
      <span class="unwritten-stamp-file">
        {props.label} {props.file}
      </span>
    </p>
    <p class="unwritten-stamp-main">{props.main}</p>
    <p class="unwritten-stamp-foot">{props.foot}</p>
  </div>
)

// The whole of an unwritten text's page: the stamp saying what it is, the cards it is planned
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
        <Stamp
          file={slug.split("/").pop()!}
          label={ui.file}
          {...(draft.dropped === undefined
            ? ui.stamp
            : {
                ...ui.shelved,
                foot: ui.shelved.foot(
                  draft.dropped && formatDay(draft.dropped, langOf(slug), "long"),
                ),
                shelved: true,
              })}
        />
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
/* The stamp (DESIGN.md, Unwritten text): the frame and the large line in marker orange, which
   is the same in both themes; the small lines in pencil, which marker orange is too light for. */
.unwritten-stamp {
  --stamp: ${MARKER_ORANGE};
  position: relative;
  box-sizing: border-box;
  width: fit-content;
  max-width: 100%;
  margin: 2.25rem 0 3rem 0.25rem;
  padding: 1.5rem 1.9rem 1.4rem;
  transform: rotate(-1.4deg);
  transform-origin: 20% 50%;
}
.unwritten-stamp-frame {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  fill: none;
  stroke: var(--stamp);
  stroke-linejoin: round;
  pointer-events: none;
}
.unwritten-stamp-frame path {
  vector-effect: non-scaling-stroke;
}
.unwritten-stamp-outer {
  stroke-width: 3px;
}
.unwritten-stamp-inner {
  stroke-width: 1px;
}
.unwritten-stamp p {
  position: relative;
  margin: 0;
}
.unwritten-stamp-head,
.unwritten-stamp-foot {
  font-size: 0.72rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--darkgray);
}
.unwritten-stamp-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.1rem 2rem;
}
.unwritten-stamp-file {
  font-family: var(--codeFont);
  letter-spacing: 0.02em;
  text-transform: none;
  overflow-wrap: anywhere;
}
.unwritten-stamp .unwritten-stamp-main {
  margin: 0.55rem 0 0.6rem;
  font-family: var(--headerFont);
  font-size: clamp(1.5rem, 6.2vw, 2.3rem);
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  color: var(--stamp);
}
.unwritten-stamp-foot {
  max-width: 30rem;
  line-height: 1.5;
}
/* Set aside, the stamp loses the marker: nothing is promised any more, so it is pencil. */
.unwritten-stamp.is-shelved {
  --stamp: var(--gray);
}
.unwritten-stamp.is-shelved .unwritten-stamp-frame {
  stroke-dasharray: 9 6;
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
    // The list is narrowed and reordered by the page's own radio buttons, in CSS alone: a
    // choice hides the entries without its tag, or hands each entry its place by title.
    const tags = tagsAmong(all.map(({ draft }) => draft))
    const places = placesByTitle(waiting.map(({ draft }) => draft))
    const marks = (draft: Draft) =>
      draft.tags.map((tag) => `${TAGGED}${tags.indexOf(tag)}`).join(" ") || undefined
    const choice = (group: string, id: string, label: string, checked = false) => (
      <label class="drafts-choice">
        <input type="radio" name={group} id={id} checked={checked} />
        <span>{label}</span>
      </label>
    )
    const tagBoxes = (draft: Draft) =>
      draft.tags.length > 0 && (
        <span class="drafts-tags">
          {draft.tags.map((tag) => (
            <span class="drafts-tag">{tag}</span>
          ))}
        </span>
      )
    return (
      <div class="drafts-page">
        {waiting.length === 0 && <p class="drafts-none">{ui.none}</p>}
        {(waiting.length > 1 || tags.length > 0) && (
          <form class="drafts-controls">
            {waiting.length > 1 && (
              <fieldset>
                <legend>{ui.order}</legend>
                {choice("drafts-order", "drafts-by-rank", ui.byRank, true)}
                {choice("drafts-order", BY_TITLE, ui.byTitle)}
              </fieldset>
            )}
            {tags.length > 0 && (
              <fieldset>
                <legend>{ui.tag}</legend>
                {choice("drafts-tag", "drafts-any-tag", ui.anyTag, true)}
                {tags.map((tag, at) => choice("drafts-tag", `${TAG_CHOICE}${at}`, tag))}
              </fieldset>
            )}
            {tags.length > 0 && (
              <style
                dangerouslySetInnerHTML={{
                  __html: tags
                    .map(
                      (_, at) =>
                        `.drafts-page:has(#${TAG_CHOICE}${at}:checked) :is(.drafts li:not(.${TAGGED}${at}),.drafts:not(:has(.${TAGGED}${at}))){display:none}`,
                    )
                    .join(""),
                }}
              />
            )}
          </form>
        )}
        {waiting.length > 0 && (
          <section class="sources drafts">
            <ol>
              {waiting.map(({ draft, rank, linkers }) => (
                <li class={marks(draft)} style={`--by-title:${places.get(draft.slug)}`}>
                  <DraftLink from={slug} draft={draft} />
                  <span class="sources-meta drafts-rank">{rank}</span>
                  {tagBoxes(draft)}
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
                <li class={marks(draft)}>
                  <DraftLink from={slug} draft={draft} />
                  {draft.dropped && (
                    <span class="sources-meta">
                      <time datetime={draft.dropped}>
                        {formatDay(draft.dropped, langOf(slug), "long")}
                      </time>
                    </span>
                  )}
                  {tagBoxes(draft)}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    )
  }
  List.css = `
.sources.drafts ol {
  display: flex;
  flex-direction: column;
  list-style: none;
  padding-left: 0;
}
.drafts-page:has(#${BY_TITLE}:checked) .drafts ol > li {
  order: var(--by-title);
}
.drafts-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem 2.5rem;
  margin: 0 0 1.5rem;
  font-size: 0.85rem;
}
.drafts-controls fieldset {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.35rem;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}
.drafts-controls legend {
  float: left;
  margin-right: 0.4rem;
  padding: 0;
  font-size: 0.7rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--gray);
}
.drafts-choice input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}
/* A choice and a draft's tag are the tag box of a note's fields; the chosen one is inked. */
.drafts-choice span,
.drafts-tag {
  padding: 0 0.3rem;
  border: 1px solid var(--lightgray);
  border-radius: 3px;
}
.drafts-choice span {
  cursor: pointer;
  color: var(--darkgray);
}
.drafts-choice input:checked + span {
  border-color: currentColor;
  color: var(--dark);
}
.drafts-choice input:focus-visible + span {
  outline: 2px solid var(--secondary);
  outline-offset: 2px;
}
.drafts-tags {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 0.3rem;
  margin-left: 0.6rem;
  font-size: 0.8rem;
  color: var(--gray);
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
