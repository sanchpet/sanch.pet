import test, { describe } from "node:test"
import assert from "node:assert"
import fs from "fs"
import os from "os"
import path from "path"
import { render } from "preact-render-to-string"
import type { FullSlug } from "../quartz/util/path"
import { translationMark, translationMarkCss } from "./translation-mark"
import { contentProblems } from "./sources-index"
import { markOf, translationOf, translationProblems } from "./translation"

const content = fs.mkdtempSync(path.join(os.tmpdir(), "translation-"))
const put = (file: string, text: string) => {
  fs.mkdirSync(path.dirname(path.join(content, file)), { recursive: true })
  fs.writeFileSync(path.join(content, file), text)
}
put("site.md", "## translation edited ru\n\nПеревёл и *вычитал*\n")

// The fixtures keep the names the site had under its language folders.
const published = new Set(["ru/evergreen/myshlenie", "en/evergreen/thinking", "en/solo"])
const html = (slug: string, value: unknown, from?: unknown, dir = content) =>
  (() => {
    const mark = translationMark(slug as FullSlug, value, from, dir, published)
    return mark ? render(mark) : ""
  })()

describe("the translation field", () => {
  test("knows two values and nothing else", () => {
    assert.strictEqual(translationOf("machine"), "machine")
    assert.strictEqual(translationOf("edited"), "edited")
    for (const value of ["Machine", "ai", true, "", undefined, ["machine"]]) {
      assert.strictEqual(translationOf(value), undefined)
    }
  })

  test("each value and language has its own sentence, named after the other language", () => {
    assert.match(markOf("en", "machine").text, /^Machine-translated from Russian, not yet edited/)
    assert.match(markOf("en", "edited").text, /^Translated from Russian with AI, edited by me/)
    assert.match(markOf("ru", "machine").text, /^Машинный перевод с английского/)
    assert.match(markOf("ru", "edited").text, /^Переведено с английского с помощью ИИ, вычитано/)
  })

  test("the owner's own wording replaces the engine's, a blank one does not", () => {
    assert.strictEqual(markOf("en", "machine", "  My words ").text, "My words")
    assert.match(markOf("en", "machine", "  ").text, /^Machine-translated/)
  })
})

describe("the mark under the title", () => {
  test("a machine translation says so and links to the original it names", () => {
    const out = html("en/evergreen/thinking", "machine", "[[myshlenie|Мышление]]")
    assert.match(out, /Machine-translated from Russian, not yet edited by me/)
    assert.match(
      out,
      /<a class="internal" href="\.\.\/\.\.\/ru\/evergreen\/myshlenie" hreflang="ru">see original<\/a>/,
    )
    assert.match(html("ru/evergreen/myshlenie", "machine", "thinking"), />см\. оригинал<\/a>/)
  })

  test("a site.md section words the sentence", () => {
    const out = html("ru/evergreen/myshlenie", "edited")
    assert.match(out, /Перевёл и вычитал/)
    assert.doesNotMatch(out, /Переведено с английского/)
  })

  test("without an original, or with one that is not on the site, there is no link", () => {
    assert.doesNotMatch(html("en/solo", "machine"), /<a /)
    assert.doesNotMatch(html("en/solo", "machine", "[[gone]]"), /<a /)
    assert.match(html("en/solo", "machine"), /Machine-translated/)
  })

  test("the home page never carries it: its text is the owner's own", () => {
    assert.strictEqual(html("index", "machine"), "")
  })

  test("an unknown value or no value shows nothing", () => {
    assert.strictEqual(html("en/evergreen/thinking", "ai"), "")
    assert.strictEqual(html("en/evergreen/thinking", undefined), "")
  })
})

describe("the slip", () => {
  const css = translationMarkCss
  const wide = css.slice(css.indexOf("@media (min-width: 1201px)"))
  const margin = wide.slice(0, wide.indexOf("\n}\n") + 3)

  test("is paper: cream with ink in both themes, not the page's ground", () => {
    assert.match(css, /\.translation-mark \{[^}]*background: #f5ecdc;[^}]*color: #2b2b2b;/)
    assert.match(css, /\.translation-mark p \{\s*color: #2b2b2b;/)
  })

  test("moves into the left margin only where the margin exists, and only on a page", () => {
    assert.ok(margin.length > 30, "a wide-screen block")
    assert.match(
      margin,
      /\.page-header \.translation-mark \{[^}]*position: absolute;[^}]*right: calc\(100% \+/,
    )
    assert.doesNotMatch(css.replace(margin, ""), /position: absolute;\s*top: 0\.25rem/)
  })

  // In the margin the slip lies over the left sidebar's box, a sticky layer as tall as the
  // contents: under it the link and the fold take no click (seen live on pages with contents).
  test("in the margin it sits above the left sidebar and below the docked contents", () => {
    const base = fs.readFileSync(
      path.join(import.meta.dirname, "../quartz/styles/base.scss"),
      "utf8",
    )
    const sidebar = Number(/\.sidebar\.left \{\s*z-index: (\d+);/.exec(base)?.[1])
    const toc = fs.readFileSync(path.join(import.meta.dirname, "dash-toc.tsx"), "utf8")
    const docked = Number(
      /\.sidebar\.left:has\(nav\.dash-toc\.docked\) \{\s*z-index: (\d+);/.exec(toc)?.[1],
    )
    const slip = Number(/\.page-header \.translation-mark \{[^}]*z-index: (\d+);/.exec(margin)?.[1])
    assert.ok(sidebar > 0 && docked > 0, "both layers found")
    assert.ok(slip > sidebar, `slip ${slip} over sidebar ${sidebar}`)
    assert.ok(slip < docked, `slip ${slip} under the docked contents ${docked}`)
  })

  test("scrolls away with the article: never sticky or fixed", () => {
    assert.doesNotMatch(css, /position: (sticky|fixed)/)
  })

  test("the contents start below it on a page that carries it", () => {
    assert.match(
      margin,
      /\.page:has\(\.page-header \.translation-mark\) nav\.dash-toc \{\s*margin-top: max\(clamp\(3rem, 20vh, 11rem\), 9\.5rem\);/,
    )
  })
})

describe("the build log", () => {
  const page = (slug: string, translation?: unknown, original?: unknown) => ({
    slug,
    frontmatter: {
      ...(translation !== undefined && { translation }),
      ...(original ? { original } : {}),
    },
  })

  test("a known value is fine, with the original it names or with none", () => {
    assert.deepStrictEqual(
      translationProblems([page("a"), page("b", "machine", "[[a]]"), page("c", "edited")]),
      [],
    )
  })

  test("an unknown value is reported", () => {
    assert.deepStrictEqual(translationProblems([page("a", "ai")]), [
      'a: unknown translation "ai", no mark shown',
    ])
  })

  test("an original that is not on the site is reported", () => {
    assert.deepStrictEqual(translationProblems([page("b", "edited", "[[gone]]")]), [
      'b: original "[[gone]]" is not on the site, no link shown',
    ])
  })

  test("a translation on the home page is reported, not shown", () => {
    assert.deepStrictEqual(translationProblems([page("index", "machine")]), [
      "index: the home page is the owner's own text, no mark shown",
    ])
  })

  test("the content problems of the build carry them", () => {
    assert.ok(
      contentProblems([page("a", "ai")]).includes('a: unknown translation "ai", no mark shown'),
    )
  })
})
