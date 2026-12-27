import test, { describe } from "node:test"
import assert from "node:assert"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { h } from "preact"
import { render } from "preact-render-to-string"
import type { QuartzComponent, QuartzComponentProps } from "../quartz/components/types"
import type { BuildCtx } from "../quartz/util/ctx"
import type { ProcessedContent } from "../quartz/plugins/vfile"
import {
  CONTENT_PROBLEM_MARK,
  CitationLinks,
  ContentProblems,
  FrontmatterLinks,
  SourceList,
  SourceTextsInPlace,
  withoutSourceTexts,
} from "./sources"

const file = (slug: string, frontmatter: Record<string, unknown>, links: string[] = []) => ({
  slug,
  frontmatter,
  links,
})
const card = file("ru/library/misbehaving", {
  type: "book",
  title: "Mis<behaving> & co",
  author: "Ричард Талер",
  year: 2015,
})
const text = file(
  "ru/posts/a",
  {
    type: "post",
    title: 'A "quoted" <title>',
    created: "2026-11-20",
    sources: ["[[misbehaving]]", "A <b>paper</b> & co", "[[gone|<i>Gone</i>]]"],
  },
  ["ru/library/misbehaving"],
)
const twin = file("en/posts/a", { type: "post", title: "A in English", created: "2026-11-21" }, [
  "ru/library/misbehaving",
])
const mention = file("ru/posts/mention", { type: "post", title: "Mention" }, [
  "ru/library/misbehaving",
])
const allFiles = [card, text, twin, mention]

function html(component: QuartzComponent, slug: string, files = allFiles): string {
  const fileData = files.find((f) => f.slug === slug)
  const ctx = { argv: { directory: "nowhere" }, allFiles: [] }
  return render(h(component, { fileData, allFiles: files, ctx } as unknown as QuartzComponentProps))
}

describe("the bibliography under a text", () => {
  const List = SourceList()

  test("a card is linked by its title, between author and year", () => {
    assert.match(
      html(List, "ru/posts/a"),
      /<h2>Источники<\/h2><ol><li id="source-1"><span class="entry">Ричард Талер\. <a class="internal" href="\.\.\/\.\.\/ru\/library\/misbehaving">Mis&lt;behaving> &amp; co<\/a>\. 2015<\/span><\/li>/,
    )
  })

  test("a plain string and a label are text, never markup, and carry no link", () => {
    const out = html(List, "ru/posts/a")
    assert.ok(
      out.includes(
        '<li id="source-2"><span class="entry">A &lt;b>paper&lt;/b> &amp; co</span></li><li id="source-3"><span class="entry">&lt;i>Gone&lt;/i></span></li>',
      ),
      out,
    )
    assert.ok(!/<b>|<i>|<behaving>/.test(out))
    assert.strictEqual(out.match(/<a /g)?.length, 1)
  })

  test("an address in a plain string is a link, the rest of the string stays text", () => {
    const paper = file("en/posts/paper", {
      type: "post",
      sources: ["L. <i>Lamport</i>. Paxos, 1998. https://doi.org/10.1145/279227.279229."],
    })
    assert.ok(
      html(List, "en/posts/paper", [paper]).includes(
        '<li id="source-1"><span class="entry">L. &lt;i>Lamport&lt;/i>. Paxos, 1998. <a class="external" href="https://doi.org/10.1145/279227.279229">https://doi.org/10.1145/279227.279229</a>.</span></li>',
      ),
    )
  })

  test("no section on a page without sources or on a card nobody names", () => {
    assert.strictEqual(html(List, "ru/posts/mention"), "")
    assert.strictEqual(html(List, "ru/library/misbehaving", [card, mention]), "")
  })
})

describe("the texts under a source card", () => {
  const List = SourceList()

  test("a text that names the card, with kind and date, the title escaped", () => {
    const out = html(List, "ru/library/misbehaving")
    assert.match(out, /<h2>Тексты по источнику<\/h2>/)
    assert.ok(
      out.includes(
        '<a class="internal" href="../../ru/posts/a">A &quot;quoted&quot; &lt;title></a>',
      ),
    )
    assert.ok(out.includes('пост · <time datetime="2026-11-20T00:00:00Z">20 нояб. 2026'))
    assert.strictEqual(out.match(/<li>/g)?.length, 1)
  })

  test("an English card dates its texts day first, as the rest of the site does", () => {
    const enCard = file("en/library/misbehaving", { type: "book", title: "Misbehaving" })
    const early = file(
      "en/posts/a",
      { type: "post", title: "A", created: "2026-11-02", sources: ["[[misbehaving]]"] },
      ["en/library/misbehaving"],
    )
    const out = html(List, "en/library/misbehaving", [card, text, early, enCard])
    assert.ok(out.includes('post · <time datetime="2026-11-02T00:00:00Z">2 Nov 2026'), out)
  })
})

describe("the stock backlinks next to the typed section", () => {
  const Stock: QuartzComponent = ({ fileData, allFiles }) =>
    h(
      "ul",
      {},
      allFiles.filter((f) => f.links?.includes(fileData.slug as never)).map((f) => f.slug),
    )
  Stock.css = ".stock {}"
  const Backlinks = withoutSourceTexts(Stock)

  test("a text listed under the card is not repeated there", () => {
    assert.strictEqual(
      html(Backlinks, "ru/library/misbehaving"),
      "<ul>en/posts/aru/posts/mention</ul>",
    )
    assert.strictEqual(
      html(Stock, "ru/library/misbehaving"),
      "<ul>ru/posts/aen/posts/aru/posts/mention</ul>",
    )
  })

  test("other pages keep their backlinks, and the block keeps its resources", () => {
    const linked = [...allFiles, file("ru/posts/b", { type: "post" }, ["ru/posts/a"])]
    assert.strictEqual(html(Backlinks, "ru/posts/a", linked), "<ul>ru/posts/b</ul>")
    assert.strictEqual(Backlinks.css, ".stock {}")
  })
})

describe("frontmatter links on their way to the content index", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "garden-sources-"))
  const write = (fp: string, frontmatter: string) => {
    fs.mkdirSync(path.dirname(path.join(dir, fp)), { recursive: true })
    // The fixtures keep the names the site had under its language folders; the language itself
    // is the page's property.
    const lang = fp.startsWith("ru/") ? "\nlang: ru" : ""
    fs.writeFileSync(path.join(dir, fp), `---\n${frontmatter}${lang}\n---\n\nBody.\n`)
  }
  write("ru/library/misbehaving.md", "type: book\naliases:\n  - Misbehaving")
  write("ru/library/draft-card.md", "type: book\ndraft: true")
  write("ru/posts/other.md", "type: post")
  write("en/posts/a.md", "type: post")
  write(
    "ru/posts/a.md",
    'type: post\nsources:\n  - "[[misbehaving]]"\n  - "[[draft-card|Draft]]"\n  - "[[other|No source]]"\n  - "[[d-999-private|Private]]"',
  )
  fs.writeFileSync(path.join(dir, "cover.jpg"), "")
  const ctx = {
    argv: { directory: dir },
    allFiles: [
      "ru/library/misbehaving.md",
      "ru/library/draft-card.md",
      "ru/posts/other.md",
      "ru/posts/a.md",
      "en/posts/a.md",
      "cover.jpg",
    ],
  } as unknown as BuildCtx
  const [plugin] = FrontmatterLinks().markdownPlugins!(ctx) as [() => Function]
  const linksOf = (slug: string, frontmatter: Record<string, unknown>) => {
    const vfile = { data: { slug, frontmatter, frontmatterLinks: ["stock", "d-034-private"] } }
    plugin()(undefined, vfile)
    return vfile.data.frontmatterLinks
  }
  test.after(() => fs.rmSync(dir, { recursive: true }))

  test("a link to a private draft or to a garden draft is dropped, a site file is kept", () => {
    assert.deepStrictEqual(
      linksOf("ru/evergreen/x", {
        drafts: ["[[d-034-private]]", "[[draft-card]]"],
        cover: "[[cover.jpg]]",
        related: "[[other]]",
      }),
      ["cover.jpg", "ru/posts/other"],
    )
    assert.deepStrictEqual(linksOf("ru/evergreen/x", { title: "No links" }), [])
  })

  test("sources give the published source cards only, whatever else they name", () => {
    const sources = [
      "[[misbehaving]]",
      "[[draft-card|Draft]]",
      "[[other|No source]]",
      "[[d-999-private|P]]",
    ]
    assert.deepStrictEqual(linksOf("ru/posts/a", { type: "post", sources }), [
      "ru/library/misbehaving",
    ])
  })

  test("a card on the site whose frontmatter is unreadable here is no card, and is reported", async (t) => {
    write("ru/library/toml.md", "type: book")
    fs.writeFileSync(path.join(dir, "ru/library/toml.md"), '---toml\ntype = "book"\n---\n')
    const tctx = { argv: { directory: dir }, allFiles: ["ru/library/toml.md", "ru/posts/a.md"] }
    const files = [
      {
        ...file("ru/library/toml", { type: "book", title: "Toml" }),
        filePath: "x/ru/library/toml.md",
      },
      {
        ...file("ru/posts/a", { type: "post", sources: ["[[toml|T]]"] }),
        filePath: "x/ru/posts/a.md",
      },
    ]
    const props = {
      fileData: files[1],
      allFiles: files,
      ctx: tctx,
    } as unknown as QuartzComponentProps
    assert.ok(
      render(h(SourceList(), props)).includes(
        '<li id="source-1"><span class="entry">T</span></li>',
      ),
    )
    const lines: string[] = []
    t.mock.method(console, "warn", (line: string) => lines.push(line))
    const content = files.map((data) => [undefined, { data }]) as unknown as ProcessedContent[]
    await ContentProblems().emit(tctx as unknown as BuildCtx, content, {} as never)
    assert.deepStrictEqual(lines, [
      `${CONTENT_PROBLEM_MARK}: ru/library/toml: frontmatter not readable as YAML, links to the page are stripped`,
      `${CONTENT_PROBLEM_MARK}: ru/posts/a: source "toml" is not a published source card, shown as text`,
    ])
  })

  test("a rebuild with a new file list forgets the card that is gone", () => {
    const rebuilt = ctx as { allFiles: string[] }
    const before = rebuilt.allFiles
    rebuilt.allFiles = before.filter((fp) => fp !== "ru/library/misbehaving.md")
    const [again] = FrontmatterLinks().markdownPlugins!(ctx) as [() => Function]
    const vfile = { data: { slug: "en/posts/a", frontmatter: { type: "post" } } }
    again()(undefined, vfile)
    rebuilt.allFiles = before
    assert.deepStrictEqual((vfile.data as { frontmatterLinks?: string[] }).frontmatterLinks, [])
  })
})

describe("a source named by any path Obsidian writes", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "garden-source-paths-"))
  const write = (fp: string, frontmatter: string) => {
    fs.mkdirSync(path.dirname(path.join(dir, fp)), { recursive: true })
    fs.writeFileSync(path.join(dir, fp), `---\n${frontmatter}\n---\n\nBody.\n`)
  }
  // Two files share the name, so Obsidian writes the link from the vault root.
  const forms = {
    bare: "book",
    section: "library/book",
    folder: "sources/library/book",
    vault: "50-garden/sources/library/book",
  }
  write("library/book.md", "type: book\ntitle: Book")
  for (const [name, target] of Object.entries(forms)) {
    write(
      `evergreen/${name}.md`,
      `type: evergreen\ntitle: ${name}\nsources:\n  - "[[${target}|Book]]"`,
    )
  }
  write(
    "evergreen/planned.md",
    'type: evergreen\ndraft: true\nsources:\n  - "[[library/book|Book]]"',
  )
  const ctx = {
    argv: { directory: dir },
    allFiles: [
      "library/book.md",
      ...Object.keys(forms).map((name) => `evergreen/${name}.md`),
      "evergreen/planned.md",
    ],
  } as unknown as BuildCtx
  test.after(() => fs.rmSync(dir, { recursive: true }))

  test("the card that places its texts lists every one of them above what is planned", () => {
    const tree = {
      type: "root",
      children: [
        {
          type: "code",
          lang: "dataviewjs",
          value: 'await dv.view("views/text-sources", { mode: "texts" })',
        },
      ] as unknown[],
    }
    const data: Record<string, unknown> = { slug: "library/book" }
    const [plugin] = SourceTextsInPlace().markdownPlugins!(ctx) as [() => Function]
    plugin()(tree, { data })
    const [texts, , planned] = tree.children.map((node) => JSON.stringify(node))
    for (const name of Object.keys(forms)) assert.ok(texts.includes(`evergreen/${name}`), name)
    assert.ok(planned.includes("evergreen/planned"))
  })

  test("each of them gets the card among its links", () => {
    const [plugin] = FrontmatterLinks().markdownPlugins!(ctx) as [() => Function]
    for (const name of Object.keys(forms)) {
      const vfile = { data: { slug: `evergreen/${name}`, frontmatter: { type: "evergreen" } } }
      plugin()(undefined, vfile)
      assert.deepStrictEqual(
        (vfile.data as { frontmatterLinks?: string[] }).frontmatterLinks,
        ["library/book"],
        name,
      )
    }
  })
})

describe("citations in the body of a text", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "garden-citations-"))
  const write = (fp: string, frontmatter: string) => {
    fs.mkdirSync(path.dirname(path.join(dir, fp)), { recursive: true })
    fs.writeFileSync(path.join(dir, fp), `---\n${frontmatter}\n---\n\nBody.\n`)
  }
  write("courses/dist-sys.md", "type: course\nauthor: Martin Kleppmann\nyear: 2025")
  write(
    "posts/a.md",
    'type: post\nsources:\n  - "[[dist-sys|Distributed Systems]]"\n  - "L. Lamport. Clocks. 1978."\n  - "L. Lamport. Paxos. 1998."',
  )
  write("index.md", "title: Home")
  const ctx = {
    argv: { directory: dir },
    allFiles: ["courses/dist-sys.md", "posts/a.md", "index.md"],
  } as unknown as BuildCtx
  test.after(() => fs.rmSync(dir, { recursive: true }))

  const text = (value: string) => ({ type: "text", value })
  const el = (tagName: string, children: unknown[], properties = {}) => ({
    type: "element",
    tagName,
    properties,
    children,
  })
  const link = (href: string, value: string) =>
    el("a", [text(value)], { className: ["citation"], href })
  const run = (slug: string, type: string | undefined, children: unknown[]) => {
    const [plugin] = CitationLinks().htmlPlugins!(ctx) as [() => Function]
    const tree = { type: "root", children }
    const vfile = { data: { slug, frontmatter: { type } } as Record<string, unknown> }
    plugin()(tree, vfile)
    return { children: tree.children, problems: vfile.data.citationProblems }
  }

  test("a citation leads to its entry, numbered as the list numbers it; the brackets stay text", () => {
    const { children, problems } = run("posts/a", "post", [
      el("p", [text("Paxos [Lamport, 1998] and the course [Kleppmann, 2025; Lamport, 1978].")]),
    ])
    assert.deepStrictEqual(children, [
      el("p", [
        text("Paxos ["),
        link("#source-3", "Lamport, 1998"),
        text("] and the course ["),
        link("#source-1", "Kleppmann, 2025"),
        text("; "),
        link("#source-2", "Lamport, 1978"),
        text("]."),
      ]),
    ])
    assert.strictEqual(problems, undefined)
  })

  test("a citation that fits no entry stays text and is reported once", () => {
    const body = () =>
      el("p", [text("So [Chandra and Toueg, 1996] say; again [Chandra and Toueg, 1996].")])
    const { children, problems } = run("posts/a", "post", [body()])
    assert.deepStrictEqual(children, [
      el("p", [
        text("So ["),
        text("Chandra and Toueg, 1996"),
        text("] say; again ["),
        text("Chandra and Toueg, 1996"),
        text("]."),
      ]),
    ])
    assert.deepStrictEqual(problems, [
      'posts/a: citation "[Chandra and Toueg, 1996]" fits no entry of its sources',
    ])
  })

  test("a citation that fits several entries is reported with their numbers", () => {
    write(
      "posts/b.md",
      'type: post\nsources:\n  - "L. Lamport. Paxos. 1998."\n  - "L. Lamport. Other. 1998."',
    )
    const bctx = { argv: { directory: dir }, allFiles: ["posts/b.md"] } as unknown as BuildCtx
    const [plugin] = CitationLinks().htmlPlugins!(bctx) as [() => Function]
    const vfile = {
      data: { slug: "posts/b", frontmatter: { type: "post" } } as Record<string, unknown>,
    }
    plugin()({ type: "root", children: [el("p", [text("[Lamport, 1998]")])] }, vfile)
    assert.deepStrictEqual(vfile.data.citationProblems, [
      'posts/b: citation "[Lamport, 1998]" fits several entries of its sources (1, 2)',
    ])
  })

  test("code, links and formulas are left alone", () => {
    const quiet = [
      el("pre", [el("code", [text("[Lamport, 1998]")])]),
      el("p", [
        el("code", [text("[Lamport, 1998]")]),
        el("a", [text("[Nobody, 1998]")], { href: "x" }),
      ]),
      el("span", [text("[Nobody, 1998]")], { className: ["katex"] }),
    ]
    const { children, problems } = run("posts/a", "post", structuredClone(quiet))
    assert.deepStrictEqual(children, quiet)
    assert.strictEqual(problems, undefined)
  })

  test("only a text has citations: a page of another kind is not read", () => {
    const body = [el("p", [text("[Lamport, 1998]")])]
    const { children, problems } = run("index", undefined, structuredClone(body))
    assert.deepStrictEqual(children, body)
    assert.strictEqual(problems, undefined)
  })

  test("the problems reach the build log with the mark", async (t) => {
    const lines: string[] = []
    t.mock.method(console, "warn", (line: string) => lines.push(line))
    const data = { ...file("posts/z", { type: "post" }), citationProblems: ["posts/z: citation x"] }
    await ContentProblems().emit(
      { argv: { directory: "nowhere" }, allFiles: [] } as unknown as BuildCtx,
      [[undefined, { data }]] as unknown as ProcessedContent[],
      {} as never,
    )
    assert.deepStrictEqual(lines, [`${CONTENT_PROBLEM_MARK}: posts/z: citation x`])
  })
})

describe("the content problems in the build log", () => {
  test("every unknown type and every source problem is a marked line", async (t) => {
    const lines: string[] = []
    t.mock.method(console, "warn", (line: string) => lines.push(line))
    const odd = file("ru/posts/odd", { type: "x\n::error::injected" })
    const content = [...allFiles, odd].map((data) => [undefined, { data }])
    const emitted = await ContentProblems().emit(
      { argv: { directory: "nowhere" }, allFiles: [] } as unknown as BuildCtx,
      content as unknown as ProcessedContent[],
      {} as never,
    )
    assert.deepStrictEqual(emitted, [])
    assert.deepStrictEqual(lines, [
      `${CONTENT_PROBLEM_MARK}: ru/posts/odd: unknown type "x\\n::error::injected"`,
      `${CONTENT_PROBLEM_MARK}: ru/posts/a: source "gone" is not a published source card, shown as text`,
    ])
  })
})
