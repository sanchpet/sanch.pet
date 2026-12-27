import test, { describe } from "node:test"
import assert from "node:assert"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import type { Element, Root } from "hast"
import type { Root as MdRoot } from "mdast"
import { h } from "preact"
import { render } from "preact-render-to-string"
import type { FullPageLayout } from "../quartz/cfg"
import type { QuartzComponent, QuartzComponentProps } from "../quartz/components/types"
import type { BuildCtx } from "../quartz/util/ctx"
import { LanguageLinks } from "./bilingual"
import { DraftList, UnwrittenBody, UnwrittenTexts, drafts } from "./drafts"
import { draftsOf, placesByTitle, plannedFor, rankOf, standings, tagsAmong } from "./drafts-index"
import { isPublication } from "./feed-atom"
import { PRIVATE_LINK_MARK, StripPrivateLinks, UNWRITTEN_LINK } from "./garden"
import { classOf } from "./page-class"
import { seriesOf } from "./series-index"
import { publishedPages, publishedSlugs, unwrittenPages } from "./site-pages"
import { PLANNED_LABEL, SourceList, SourceTextsInPlace } from "./sources"
import { buildSources } from "./sources-index"
import { eventsOf } from "./stream-events"

const SENTINEL = "SENTINEL-BODY-XYZZY"

describe("what a note is to the site", () => {
  test("a text with draft: true is unwritten, any other draft is private", () => {
    assert.strictEqual(classOf({ type: "evergreen" }), "published")
    assert.strictEqual(classOf({}), "published")
    assert.strictEqual(classOf({ type: "evergreen", draft: true }), "unwritten")
    assert.strictEqual(classOf({ type: "post", draft: "true" }), "unwritten")
    assert.strictEqual(
      classOf({ type: "evergreen", draft: true, dropped: "2026-12-20" }),
      "unwritten",
    )
    for (const type of ["note", "book", "course", "tool", "stream", undefined]) {
      assert.strictEqual(classOf({ type, draft: true }), "private", String(type))
    }
    assert.strictEqual(classOf(undefined), "private")
  })
})

const text = (fields: string, body = "") => `---\n${fields}\n---\n${body}`
const notes: Record<string, string> = {
  "evergreen/written.md": text(
    'type: evergreen\ntitle: Written\nseries: S\npublished: 2026-12-01\nsources:\n  - "[[course]]"',
  ),
  "posts/passing.md": text("type: post\ntitle: Passing\npublished: 2026-12-02"),
  "courses/course.md": text("type: course\ntitle: The Course"),
  "drafts.md": text("type: drafts\ntitle: Drafts"),
  "evergreen/planned.md": text(
    'type: evergreen\naliases:\n  - Planned text\nseries: S\ncreated: 2026-12-03\ntags:\n  - raft\n  - broadcast\nsources:\n  - "[[course]]"\ndraft: true',
    `\n${SENTINEL} of the planned text.\n`,
  ),
  "evergreen/bare.md": text("type: evergreen\ntags: raft\ndraft: true", SENTINEL),
  "evergreen/aside.md": text(
    'type: evergreen\ntitle: Aside\ndropped: 2026-12-20\nsources:\n  - "[[course]]"\ndraft: true',
    SENTINEL,
  ),
  "library/unread.md": text("type: book\ndraft: true", SENTINEL),
}

function corpus() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "garden-drafts-"))
  for (const [fp, body] of Object.entries(notes)) {
    fs.mkdirSync(path.dirname(path.join(dir, fp)), { recursive: true })
    fs.writeFileSync(path.join(dir, fp), body)
  }
  const output = path.join(dir, "public")
  const ctx = {
    argv: { directory: dir, output },
    allFiles: Object.keys(notes),
    cfg: { configuration: { locale: "en-GB", baseUrl: "example.org", pageTitle: "t" } },
  } as unknown as BuildCtx
  return { dir, output, ctx }
}

const asPages = (pages: Map<string, Record<string, unknown>>) =>
  [...pages].map(([slug, frontmatter]) => ({ slug, frontmatter }))

describe("the unwritten texts stay out of what the site publishes", () => {
  const { dir, ctx } = corpus()
  test.after(() => fs.rmSync(dir, { recursive: true }))

  test("they are a set of their own, and a draft that is no text is in neither", () => {
    assert.deepStrictEqual([...publishedSlugs(ctx)].sort(), [
      "courses/course",
      "drafts",
      "evergreen/written",
      "posts/passing",
    ])
    assert.deepStrictEqual([...unwrittenPages(ctx).keys()].sort(), [
      "evergreen/aside",
      "evergreen/bare",
      "evergreen/planned",
    ])
  })

  test("the feed takes none", () => {
    for (const [slug, frontmatter] of unwrittenPages(ctx)) {
      assert.strictEqual(isPublication({ slug, frontmatter }), false, slug)
    }
  })

  test("the stream has no event of one", () => {
    for (const [slug, frontmatter] of unwrittenPages(ctx)) {
      assert.deepStrictEqual(eventsOf({ slug, frontmatter }), [], slug)
    }
  })

  test("a source card does not list one among its texts", () => {
    const sources = buildSources(asPages(publishedPages(ctx)))
    assert.deepStrictEqual(
      sources.texts.get("courses/course")?.map((listing) => listing.slug),
      ["evergreen/written"],
    )
    assert.ok(!sources.references.has("evergreen/planned"))
  })

  test("a series does not count one among its members", () => {
    assert.deepStrictEqual(seriesOf(publishedPages(ctx), "evergreen/written"), [])
  })

  test("search and the sitemap are made after the stock filter has dropped every draft", () => {
    const config = fs.readFileSync(
      path.join(import.meta.dirname, "..", "quartz.config.yaml"),
      "utf8",
    )
    assert.match(config, /source: "@quartz-community\/remove-draft"\n\s+enabled: true/)
  })
})

describe("a link to an unwritten text", () => {
  const { dir, ctx } = corpus()
  test.after(() => fs.rmSync(dir, { recursive: true }))
  const link = (slug: string): Element => ({
    type: "element",
    tagName: "a",
    properties: { className: ["internal"], "data-slug": slug, href: `../${slug}` },
    children: [{ type: "text", value: slug }],
  })
  const run = (
    plugin: { htmlPlugins?: (ctx: BuildCtx) => unknown[] },
    tree: Root,
    links: string[],
  ) => {
    const file = { data: { slug: "evergreen/written", links } }
    for (const make of plugin.htmlPlugins!(ctx) as (() => (tree: Root, file: unknown) => void)[]) {
      make()(tree, file)
    }
    return file.data.links
  }

  test("is found by its name once no published page takes it", () => {
    const tree: Root = { type: "root", children: [link("planned"), link("passing")] }
    const links = run(LanguageLinks(), tree, ["planned", "passing"])
    assert.deepStrictEqual(links, ["evergreen/planned", "posts/passing"])
    assert.strictEqual((tree.children[0] as Element).properties["data-slug"], "evergreen/planned")
  })

  test("stays a link with a mark of its own, while a private one is stripped and reported", (t) => {
    const warn = t.mock.method(console, "warn", () => {})
    const tree: Root = {
      type: "root",
      children: [link("evergreen/planned"), link("d-045-private"), link("library/unread")],
    }
    const links = run(StripPrivateLinks(), tree, [
      "evergreen/planned",
      "d-045-private",
      "library/unread",
    ])
    const [kept, ...rest] = tree.children
    assert.deepStrictEqual((kept as Element).properties.className, ["internal", UNWRITTEN_LINK])
    assert.deepStrictEqual(
      rest.map((node) => node.type),
      ["text", "text"],
    )
    assert.deepStrictEqual(links, ["evergreen/planned"])
    const said = warn.mock.calls.map((call) => String(call.arguments[0]))
    assert.strictEqual(said.length, 2)
    assert.ok(said.every((line) => line.startsWith(PRIVATE_LINK_MARK) && !line.includes("planned")))
  })
})

describe("the standing of a draft", () => {
  const card = { slug: "courses/course", frontmatter: { type: "course" } }
  const draft = (slug: string, frontmatter: Record<string, unknown> = {}) => ({
    slug,
    frontmatter: { type: "evergreen", draft: true, ...frontmatter },
  })
  const all = draftsOf(
    [
      draft("evergreen/b", { title: "B", sources: ["[[course]]", "A paper, 1998"] }),
      draft("evergreen/a", { aliases: ["A"] }),
      draft("evergreen/c", { title: "C", sources: ["[[no-such-card]]"] }),
      draft("evergreen/d", { title: "D", sources: ["[[course]]"], dropped: "2026-12-20" }),
    ],
    [card, { slug: "evergreen/written", frontmatter: { type: "evergreen" } }],
  )
  const by = (slug: string) => all.find((found) => found.slug === slug)!

  test("a source card is worth 3, an evergreen note 2, any other page 1", () => {
    assert.strictEqual(rankOf(by("evergreen/a"), []), 0)
    assert.strictEqual(rankOf(by("evergreen/b"), []), 3)
    assert.strictEqual(rankOf(by("evergreen/c"), []), 0)
    const linkers = [
      { slug: "evergreen/written", type: "evergreen" },
      { slug: "evergreen/other", type: "evergreen" },
      { slug: "posts/passing", type: "post" },
      { slug: "study-plan" },
    ]
    assert.strictEqual(rankOf(by("evergreen/b"), linkers), 3 + 2 + 2 + 1 + 1)
  })

  test("the list runs from the highest rank and names who links", () => {
    const list = standings(all, [
      { slug: "evergreen/written", type: "evergreen", links: ["evergreen/a", "evergreen/c"] },
      { slug: "posts/passing", type: "post", links: ["evergreen/a"] },
      { slug: "evergreen/a", type: "evergreen", links: ["evergreen/a"] },
      // The card lists what is planned from it; that is the 3 already, not a link on top.
      { slug: "courses/course", type: "course", links: ["evergreen/b", "evergreen/a"] },
    ])
    assert.deepStrictEqual(
      list.map(({ draft, rank, linkers }) => [draft.title, rank, linkers.map((l) => l.slug)]),
      [
        ["A", 4, ["courses/course", "evergreen/written", "posts/passing"]],
        ["B", 3, []],
        ["D", 3, []],
        ["C", 2, ["evergreen/written"]],
      ],
    )
  })

  test("a draft keeps its tags, and the list knows every tag and the order by title", () => {
    const tagged = draftsOf(
      [
        draft("evergreen/z", { title: "alpha", tags: ["raft", "#clocks", "raft", ""] }),
        draft("evergreen/y", { title: "Beta", tags: "raft" }),
        draft("evergreen/x", { title: "Gamma" }),
      ],
      [],
    )
    assert.deepStrictEqual(
      tagged.map((found) => found.tags),
      [["raft", "clocks"], ["raft"], []],
    )
    assert.deepStrictEqual(tagsAmong(tagged), ["clocks", "raft"])
    assert.deepStrictEqual(
      [...placesByTitle([...tagged].reverse())],
      [
        ["evergreen/z", 0],
        ["evergreen/y", 1],
        ["evergreen/x", 2],
      ],
    )
  })

  test("a card plans what names it, less what was set aside", () => {
    assert.deepStrictEqual(
      plannedFor("courses/course", all).map((planned) => planned.slug),
      ["evergreen/b"],
    )
    assert.strictEqual(by("evergreen/d").dropped, "2026-12-20")
  })
})

describe("the page of an unwritten text", () => {
  const { dir, output, ctx } = corpus()
  test.after(() => fs.rmSync(dir, { recursive: true }))
  const Head: QuartzComponent = ({ fileData }) =>
    h("head", null, h("title", null, String(fileData.frontmatter?.title)))
  const Title: QuartzComponent = ({ fileData }) =>
    h("h1", null, String(fileData.frontmatter?.title))
  const layout: FullPageLayout = {
    head: Head,
    header: [],
    beforeBody: [Title],
    pageBody: UnwrittenBody(),
    afterBody: [DraftList()],
    left: [],
    right: [],
    footer: [],
    frame: "default",
  }
  const published = [...publishedPages(ctx)].map(([slug, frontmatter]) => {
    const links = slug === "evergreen/written" ? ["evergreen/planned"] : []
    return [{ type: "root", children: [] }, { data: { slug, frontmatter, links } }]
  })
  const resources = { css: [], js: [], additionalHead: [] }

  test("has the title, the notice and who links, is noindex, and has none of the body", async () => {
    const emitter = UnwrittenTexts({ layout })
    for await (const _ of emitter.emit(ctx, published as never, resources) as AsyncGenerator) void _
    const pages = ["planned", "bare", "aside"].map((name) =>
      fs.readFileSync(path.join(output, "evergreen", `${name}.html`), "utf8"),
    )
    const [planned, bare, aside] = pages
    for (const page of pages) {
      assert.ok(!page.includes(SENTINEL))
      assert.match(page, /<head><meta name="robots" content="noindex"\/>/)
    }
    assert.match(planned, /<h1>Planned text<\/h1>/)
    // The stamp is words, not a picture: its three lines and the file it stands on.
    assert.match(planned, /<p class="unwritten-stamp-main">Subject under study<\/p>/)
    assert.match(planned, /Research in progress/)
    assert.match(planned, /Access restricted\./)
    assert.match(planned, /File planned</)
    assert.match(planned, /<svg class="unwritten-stamp-frame"[^>]*aria-hidden="true"/)
    assert.ok(!planned.includes("is-shelved"))
    assert.match(planned, /href="\.\.\/courses\/course"[^>]*>The Course</)
    assert.match(planned, /href="\.\.\/evergreen\/written"[^>]*>Written</)
    assert.match(planned, /href="\.\.\/drafts"/)
    assert.match(bare, /<h1>bare<\/h1>/)
    assert.match(aside, /class="unwritten-stamp is-shelved"/)
    assert.match(aside, /Research suspended/)
    assert.match(aside, /Set aside on 20 December 2026\. The file is retained\./)
    assert.ok(!aside.includes("Subject under study"))
    assert.ok(!fs.existsSync(path.join(output, "library", "unread.html")))
  })

  test("nothing read of a draft holds its body", () => {
    assert.ok(!JSON.stringify([drafts(ctx), [...unwrittenPages(ctx)]]).includes(SENTINEL))
  })
})

describe("the lists that show the drafts", () => {
  const { dir, ctx } = corpus()
  test.after(() => fs.rmSync(dir, { recursive: true }))
  const files = [...publishedPages(ctx)].map(([slug, frontmatter]) => ({
    slug,
    frontmatter,
    links: [] as string[],
  }))
  const html = (component: QuartzComponent, slug: string) =>
    render(
      h(component, {
        fileData: files.find((found) => found.slug === slug),
        allFiles: files,
        ctx,
      } as unknown as QuartzComponentProps),
    )

  test("a source card continues its texts with what is planned from it", () => {
    const out = html(SourceList(), "courses/course")
    const section = out.slice(out.indexOf("<h2>Related writings</h2>"), out.indexOf("</section>"))
    assert.match(section, />Written<\/a>/)
    const planned = section.slice(section.indexOf(`<p class="${PLANNED_LABEL}">Planned</p>`))
    assert.match(
      planned,
      new RegExp(
        `<a class="internal ${UNWRITTEN_LINK}" href="../evergreen/planned">Planned text</a>`,
      ),
    )
    assert.ok(!planned.includes("Written"))
    // A draft set aside is planned no longer.
    assert.ok(!out.includes("Aside"))
    assert.ok(!out.includes(SENTINEL))
  })

  test("a card that places its texts itself places the planned ones under them", () => {
    const block = 'await dv.view("views/text-sources", { mode: "texts" })'
    const tree: MdRoot = {
      type: "root",
      children: [
        { type: "heading", depth: 2, children: [{ type: "text", value: "Related writings" }] },
        { type: "code", lang: "dataviewjs", value: block },
      ],
    }
    const data: Record<string, unknown> = { slug: "courses/course" }
    const [plugin] = SourceTextsInPlace().markdownPlugins!(ctx) as (() => (
      tree: MdRoot,
      file: unknown,
    ) => void)[]
    plugin()(tree, { data })
    assert.deepStrictEqual(
      tree.children.map((node) => node.type),
      ["heading", "list", "paragraph", "list"],
    )
    assert.strictEqual(data.sourceTextsPlaced, true)
    const flat = JSON.stringify(tree.children)
    assert.ok(flat.includes(PLANNED_LABEL))
    assert.match(JSON.stringify(tree.children[3]), /"url":"evergreen\/planned"/)
    assert.ok(!flat.includes("evergreen/aside"))
    // Placed in the note, the list is not repeated under the page.
    const again = render(
      h(SourceList(), {
        fileData: { slug: "courses/course", sourceTextsPlaced: true },
        allFiles: files,
        ctx,
      } as unknown as QuartzComponentProps),
    )
    assert.ok(!again.includes(PLANNED_LABEL))
  })

  test("the list of drafts shows tags, narrows to one and can be read by title", () => {
    const out = html(DraftList(), "drafts")
    // bare: tag raft; planned: raft and broadcast. Tags in order: broadcast 0, raft 1.
    assert.match(out, /<span class="drafts-tag">raft<\/span>/)
    assert.match(out, /<input type="radio" name="drafts-tag" id="drafts-tag-0"\/?><span>broadcast</)
    assert.match(out, /<input type="radio" name="drafts-tag" id="drafts-any-tag" checked/)
    assert.ok(
      out.includes(
        ".drafts-page:has(#drafts-tag-1:checked) :is(.drafts li:not(.drafts-has-1),.drafts:not(:has(.drafts-has-1))){display:none}",
      ),
    )
    assert.match(
      out,
      /<li class="drafts-has-1 drafts-has-0" style="--by-title:1;?">.*?Planned text/,
    )
    assert.match(out, /<li class="drafts-has-1" style="--by-title:0;?">.*?bare/)
    assert.match(out, /id="drafts-by-rank" checked/)
    assert.match(out, /id="drafts-by-title"/)
    // The one set aside stands apart and has no tag: any chosen tag hides it.
    assert.match(out, /<h2>Set aside<\/h2>/)
    assert.ok(!out.includes(SENTINEL))
  })
})
