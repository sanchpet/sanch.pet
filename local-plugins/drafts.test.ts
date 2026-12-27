import test, { describe } from "node:test"
import assert from "node:assert"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import type { Element, Root } from "hast"
import { h } from "preact"
import type { FullPageLayout } from "../quartz/cfg"
import type { QuartzComponent } from "../quartz/components/types"
import type { BuildCtx } from "../quartz/util/ctx"
import { LanguageLinks } from "./bilingual"
import { DraftList, PlannedTexts, UnwrittenBody, UnwrittenTexts, drafts } from "./drafts"
import { draftsOf, plannedFor, rankOf, standings } from "./drafts-index"
import { isPublication } from "./feed-atom"
import { PRIVATE_LINK_MARK, StripPrivateLinks, UNWRITTEN_LINK } from "./garden"
import { classOf } from "./page-class"
import { seriesOf } from "./series-index"
import { publishedPages, publishedSlugs, unwrittenPages } from "./site-pages"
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
    'type: evergreen\naliases:\n  - Planned text\nseries: S\ncreated: 2026-12-03\nsources:\n  - "[[course]]"\ndraft: true',
    `\n${SENTINEL} of the planned text.\n`,
  ),
  "evergreen/bare.md": text("type: evergreen\ndraft: true", SENTINEL),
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
    ])
    assert.deepStrictEqual(
      list.map(({ draft, rank, linkers }) => [draft.title, rank, linkers.map((l) => l.slug)]),
      [
        ["A", 3, ["evergreen/written", "posts/passing"]],
        ["B", 3, []],
        ["D", 3, []],
        ["C", 2, ["evergreen/written"]],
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
    afterBody: [DraftList(), PlannedTexts()],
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
    assert.match(planned, /Not written yet/)
    assert.match(planned, /href="\.\.\/courses\/course"[^>]*>The Course</)
    assert.match(planned, /href="\.\.\/evergreen\/written"[^>]*>Written</)
    assert.match(planned, /href="\.\.\/drafts"/)
    assert.match(bare, /<h1>bare<\/h1>/)
    assert.match(aside, /Set aside on 20 December 2026\./)
    assert.ok(!aside.includes("Not written yet"))
    assert.ok(!fs.existsSync(path.join(output, "library", "unread.html")))
  })

  test("nothing read of a draft holds its body", () => {
    assert.ok(!JSON.stringify([drafts(ctx), [...unwrittenPages(ctx)]]).includes(SENTINEL))
  })
})
