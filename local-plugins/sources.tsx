import type { Element, ElementContent, Root, Text } from "hast"
import type { ListItem, Root as MdRoot } from "mdast"
import { SKIP, visit } from "unist-util-visit"
import type { QuartzComponent, QuartzComponentConstructor } from "../quartz/components/types"
import type { QuartzEmitterPlugin, QuartzTransformerPlugin } from "../quartz/plugins/types"
import type { QuartzPluginData } from "../quartz/plugins/vfile"
import type { BuildCtx } from "../quartz/util/ctx"
import { FilePath, FullSlug, resolveRelative, slugifyFilePath } from "../quartz/util/path"
import { anchorOf, cited, citationsIn, linkified } from "./citations"
import { drafts } from "./drafts"
import { plannedFor } from "./drafts-index"
import { UNWRITTEN_LINK } from "./garden"
import { publishedPages, publishedSlugs } from "./site-pages"
import { isSource, isText } from "./kinds"
import { OTHER_LANGUAGE, languageOf } from "./languages"
import { neighbours } from "./neighbour"
import {
  buildSources,
  contentProblems,
  linkTargets,
  referenceParts,
  resolveLink,
  textsFor,
  type Page,
  type Sources,
} from "./sources-index"

// publish.yaml greps the build log for this: a `type` outside the registry, a `sources`
// entry that names no published card.
export const CONTENT_PROBLEM_MARK = "garden: content problem"

const UI = {
  ru: {
    locale: "ru-RU",
    sources: "Источники",
    texts: "Тексты по источнику",
    planned: "Задумано",
    kinds: { post: "пост", evergreen: "вечнозелёная заметка", note: "заметка" } as Record<
      string,
      string
    >,
  },
  en: {
    locale: "en-GB",
    sources: "Sources",
    texts: "Related writings",
    planned: "Planned",
    kinds: { post: "post", evergreen: "evergreen note", note: "note" } as Record<string, string>,
  },
}

// A link target in the form slugs have, as the stock frontmatter parser makes it.
function slugTarget(target: string): string {
  const [file] = target.split("#")
  return slugifyFilePath((file.endsWith(".md") ? file : `${file}.md`) as FilePath)
}

// The relation is needed twice: while a page is parsed, to give it its links, when only the
// files on disk can tell what the other pages are; and when pages are rendered, from their data.
const onDisk = new WeakMap<object, Sources>()
function sourcesOnDisk(ctx: BuildCtx): Sources {
  let sources = onDisk.get(ctx.allFiles)
  if (!sources) {
    const pages = [...publishedPages(ctx)].map(([slug, frontmatter]) => ({ slug, frontmatter }))
    sources = buildSources(pages, slugTarget, neighbours(ctx))
    onDisk.set(ctx.allFiles, sources)
  }
  return sources
}

// A note on the site whose frontmatter publishedPages could not read: links to it are
// stripped, so it takes no part in the relation either.
function unreadable(file: QuartzPluginData, ctx: BuildCtx): boolean {
  return !!file.filePath?.endsWith(".md") && !publishedSlugs(ctx).has(file.slug!)
}

function pagesOf(files: QuartzPluginData[], ctx: BuildCtx): Page[] {
  return files.flatMap((file) =>
    file.slug && !unreadable(file, ctx)
      ? [{ slug: file.slug, frontmatter: (file.frontmatter ?? {}) as Page["frontmatter"] }]
      : [],
  )
}

const rendered = new WeakMap<object, Sources>()
function sourcesOf(allFiles: QuartzPluginData[], ctx: BuildCtx): Sources {
  let sources = rendered.get(allFiles)
  if (!sources) {
    sources = buildSources(pagesOf(allFiles, ctx), slugTarget, neighbours(ctx))
    rendered.set(allFiles, sources)
  }
  return sources
}

// A link in a frontmatter property goes to the content index and the graph without passing
// StripPrivateLinks, which sees the body only. Keep those that lead to a page or a file of
// the site, resolved here; `sources` gives the cards it names.
export const FrontmatterLinks: QuartzTransformerPlugin = () => ({
  name: "FrontmatterLinks",
  markdownPlugins(ctx) {
    const published = publishedSlugs(ctx)
    return [
      () => (_tree, file) => {
        const slug = file.data.slug!
        const lang = languageOf(slug)
        const { sources: _sources, ...properties } = (file.data.frontmatter ??
          {}) as Page["frontmatter"]
        const links = linkTargets(properties).flatMap(
          (target) => resolveLink(slugTarget(target), lang, published) ?? [],
        )
        const cards = sourcesOnDisk(ctx).references.get(slug) ?? []
        // A source card carries the number of texts that name it: a Bases view sorts and
        // shows it like any property of the card.
        if (file.data.frontmatter && isSource(file.data.frontmatter.type))
          file.data.frontmatter.writings = sourcesOnDisk(ctx).texts.get(slug)?.length ?? 0
        // CrawlLinks reads this list; a full slug passes through its resolver unchanged.
        ;(file.data as { frontmatterLinks?: string[] }).frontmatterLinks = [
          ...new Set([...links, ...cards.flatMap((ref) => ref.slug ?? [])]),
        ]
      },
    ]
  },
})

// While pages are parsed a text's title is still where Obsidian keeps it, in `aliases`.
export function titleOnDisk(ctx: BuildCtx, slug: string): string | undefined {
  const fm = publishedPages(ctx).get(slug) ?? {}
  const first = [fm.title, fm.aliases].flat().find((v) => typeof v === "string" && v.trim())
  return typeof first === "string" ? first.trim() : undefined
}

export const PLANNED_LABEL = "sources-planned"

const TEXTS_BLOCK = /text-sources["'][^)]*mode:\s*["']texts["']/

const dated = (day: string, locale: string) =>
  new Date(day).toLocaleDateString(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  })

// A source card places its texts itself: where the note has the Obsidian block that lists
// them, the site lists them too, under the note's own heading. A card without the block gets
// the list under the page (SourceList). Must run before ObsidianOnlyBlocks removes the block.
export const SourceTextsInPlace: QuartzTransformerPlugin = () => ({
  name: "SourceTextsInPlace",
  markdownPlugins(ctx) {
    return [
      () => (tree: MdRoot, file) => {
        const slug = file.data.slug!
        const at = tree.children.findIndex(
          (node) =>
            node.type === "code" && node.lang === "dataviewjs" && TEXTS_BLOCK.test(node.value),
        )
        if (at < 0) return
        const lang = languageOf(slug) === "en" ? "en" : "ru"
        const ui = UI[lang]
        const texts = textsFor(sourcesOnDisk(ctx).texts.get(slug) ?? [])
        const planned = plannedFor(slug, drafts(ctx))
        if (!texts.length && !planned.length) return
        const item = (text: (typeof texts)[number]): ListItem => ({
          type: "listItem",
          children: [
            {
              type: "paragraph",
              children: [
                {
                  type: "link",
                  // CrawlLinks takes a full slug as it is and makes the address relative to the page.
                  url: text.slug,
                  children: [{ type: "text", value: titleOnDisk(ctx, text.slug) ?? text.title }],
                },
                {
                  type: "emphasis",
                  data: { hName: "span", hProperties: { className: ["sources-meta"] } },
                  children: [
                    {
                      type: "text",
                      value: [
                        ui.kinds[text.type] ?? text.type,
                        text.published ? dated(text.published, ui.locale) : "",
                      ]
                        .filter(Boolean)
                        .join(" · "),
                    },
                  ],
                },
              ],
            },
          ],
        })
        // The texts not written yet continue the list under a label of their own; the link
        // takes its dashed line from StripPrivateLinks, as any link to a draft does.
        const waiting = (draft: (typeof planned)[number]): ListItem => ({
          type: "listItem",
          children: [
            {
              type: "paragraph",
              children: [
                { type: "link", url: draft.slug, children: [{ type: "text", value: draft.title }] },
              ],
            },
          ],
        })
        tree.children.splice(
          at,
          1,
          ...(texts.length
            ? [{ type: "list" as const, ordered: false, children: texts.map(item) }]
            : []),
          ...(planned.length
            ? [
                {
                  type: "paragraph" as const,
                  data: { hProperties: { className: [PLANNED_LABEL] } },
                  children: [{ type: "text" as const, value: ui.planned }],
                },
                { type: "list" as const, ordered: false, children: planned.map(waiting) },
              ]
            : []),
        )
        ;(file.data as { sourceTextsPlaced?: boolean }).sourceTextsPlaced = true
      },
    ]
  },
})

// Where a citation must not be looked for: it is already a link, or it is not prose.
const NOT_PROSE = new Set(["a", "code", "pre", "script", "style", "svg", "math"])
const isFormula = (node: Element) =>
  [node.properties?.className ?? []].flat().some((name) => /^(katex|math)/.test(String(name)))

type Cited = { citationProblems?: string[] }

// «[Lamport, 1998]» in a text leads to its entry in the list under it (SourceList numbers the
// entries the same way). A citation no entry fits, or several do, is a problem of the content.
export const CitationLinks: QuartzTransformerPlugin = () => ({
  name: "CitationLinks",
  htmlPlugins(ctx) {
    return [
      () => (tree: Root, file) => {
        const slug = file.data.slug!
        if (!isText((file.data.frontmatter as Page["frontmatter"] | undefined)?.type)) return
        const references = sourcesOnDisk(ctx).references.get(slug) ?? []
        const problems: string[] = []
        visit(tree, (node, at, parent) => {
          if (node.type === "element" && (NOT_PROSE.has(node.tagName) || isFormula(node))) {
            return SKIP
          }
          if (node.type !== "text" || !parent || at === undefined) return
          const marks = citationsIn(node.value)
          if (!marks.length) return
          const put = marks.map((mark): ElementContent => {
            if (typeof mark === "string") return { type: "text", value: mark }
            const fits = cited(mark, references)
            const text: Text = { type: "text", value: mark.text }
            if (fits.length === 1) {
              return {
                type: "element",
                tagName: "a",
                properties: { className: ["citation"], href: `#${anchorOf(fits[0])}` },
                children: [text],
              }
            }
            const fate = fits.length
              ? `fits several entries of its sources (${fits.map((at) => at + 1).join(", ")})`
              : "fits no entry of its sources"
            problems.push(`${slug}: citation ${JSON.stringify(`[${mark.text}]`)} ${fate}`)
            return text
          })
          parent.children.splice(at, 1, ...put)
          return [SKIP, at + put.length]
        })
        if (problems.length) (file.data as Cited).citationProblems = [...new Set(problems)]
      },
    ]
  },
})

export const ContentProblems: QuartzEmitterPlugin = () => ({
  name: "ContentProblems",
  async emit(ctx, content) {
    const files = content.map(([, file]) => file.data)
    const unread = files
      .filter((file) => unreadable(file, ctx))
      .map(
        (file) => `${file.slug}: frontmatter not readable as YAML, links to the page are stripped`,
      )
    const found = contentProblems(pagesOf(files, ctx), slugTarget, neighbours(ctx))
    const citations = files.flatMap((file) => (file as Cited).citationProblems ?? [])
    for (const problem of [...unread, ...found, ...citations]) {
      console.warn(`${CONTENT_PROBLEM_MARK}: ${problem}`)
    }
    return []
  },
})

// Under a text: its bibliography. Under a source card: the texts that name it.
export const SourceList = (() => {
  const List: QuartzComponent = ({ fileData, allFiles, ctx }) => {
    const slug = fileData.slug
    if (!slug) return null
    const lang = languageOf(slug) === "en" ? "en" : "ru"
    const ui = UI[lang]
    const sources = sourcesOf(allFiles, ctx)
    const references = sources.references.get(slug) ?? []
    const placed = (fileData as { sourceTextsPlaced?: boolean }).sourceTextsPlaced
    const texts = placed ? [] : textsFor(sources.texts.get(slug) ?? [])
    const planned = placed ? [] : plannedFor(slug, drafts(ctx))
    const href = (target: string) => resolveRelative(slug, target as FullSlug)

    return (
      <>
        {references.length > 0 && (
          <section class="sources">
            <h2>{ui.sources}</h2>
            <ol>
              {references.map((ref, at) => {
                const { lead, title, tail } = referenceParts(ref)
                return (
                  <li id={anchorOf(at)}>
                    <span class="entry">
                      {lead}
                      {ref.slug ? (
                        <a class="internal" href={href(ref.slug)}>
                          {title}
                        </a>
                      ) : ref.href ? (
                        <a class="external" href={ref.href} hreflang={OTHER_LANGUAGE}>
                          {title}
                        </a>
                      ) : (
                        linkified(title).map((piece) =>
                          typeof piece === "string" ? (
                            piece
                          ) : (
                            <a class="external" href={piece.url}>
                              {piece.url}
                            </a>
                          ),
                        )
                      )}
                      {tail}
                    </span>
                  </li>
                )
              })}
            </ol>
          </section>
        )}
        {texts.length + planned.length > 0 && (
          <section class="sources">
            <h2>{ui.texts}</h2>
            <ul>
              {texts.map((text) => (
                <li>
                  <a class="internal" href={href(text.slug)}>
                    {text.title}
                  </a>
                  <span class="sources-meta">
                    {ui.kinds[text.type] ?? text.type}
                    {text.published && (
                      <>
                        {" · "}
                        <time datetime={text.published}>{dated(text.published, ui.locale)}</time>
                      </>
                    )}
                  </span>
                </li>
              ))}
            </ul>
            {planned.length > 0 && (
              <>
                <p class={PLANNED_LABEL}>{ui.planned}</p>
                <ul>
                  {planned.map((draft) => (
                    <li>
                      <a class={`internal ${UNWRITTEN_LINK}`} href={href(draft.slug)}>
                        {draft.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        )}
      </>
    )
  }

  List.css = `
.sources {
  margin: 0 0 1.5rem;
}
.sources h2 {
  margin: 0 0 0.5rem;
  font-size: 1.2rem;
}
.sources :is(ol, ul) {
  margin: 0;
  padding-left: 1.4rem;
}
.sources li {
  margin: 0.25rem 0;
  overflow-wrap: anywhere;
}
/* What is planned from a source continues its texts under a label, as a field's name is set. */
p.${PLANNED_LABEL} {
  margin: 0.9rem 0 0.25rem;
  font-size: 0.7rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--gray);
}
.sources-meta {
  font-style: normal;
  margin-left: 0.6rem;
  font-size: 0.85rem;
  color: var(--gray);
}
`
  return List
}) satisfies QuartzComponentConstructor

// The stock Backlinks block would repeat on a source card the texts its typed section shows.
export function withoutSourceTexts(Stock: QuartzComponent): QuartzComponent {
  const Backlinks: QuartzComponent = (props) => {
    const listed = sourcesOf(props.allFiles, props.ctx).texts.get(props.fileData.slug ?? "")
    if (!listed) return <Stock {...props} />
    const shown = new Set(listed.map((text) => text.slug))
    return <Stock {...props} allFiles={props.allFiles.filter((file) => !shown.has(file.slug!))} />
  }
  Backlinks.css = Stock.css
  Backlinks.beforeDOMLoaded = Stock.beforeDOMLoaded
  Backlinks.afterDOMLoaded = Stock.afterDOMLoaded
  return Backlinks
}
