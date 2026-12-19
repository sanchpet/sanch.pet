import assert from "node:assert"
import { describe, test } from "node:test"
import { movedPages } from "./bilingual"
import { countedPath } from "./analytics"
import { siteFrom } from "./languages"
import { counterpart, neighbourPage, neighbourUrl } from "./neighbour"

const russian = new Map<string, Record<string, unknown>>([
  ["index", { title: "sanchpet" }],
  ["stream", { type: "stream" }],
  ["posts/index", { type: "stream" }],
  ["posts/the-escapist", { type: "post" }],
  ["evergreen/myshlenie", { type: "evergreen" }],
  [
    "evergreen/dve",
    { type: "evergreen", formerly: ["ru/evergreen/two"], tags: ["развитие", "focus"] },
  ],
])

describe("which site is built", () => {
  test("the English one unless SITE says otherwise; a misspelt one stops the build", () => {
    assert.strictEqual(siteFrom(undefined), "en")
    assert.strictEqual(siteFrom("ru"), "ru")
    assert.throws(() => siteFrom("rus"), /"rus"/)
  })
})

describe("a link to the other site", () => {
  test("finds the page by name, by address and by its place in the vault", () => {
    assert.strictEqual(neighbourPage("the-escapist", russian), "posts/the-escapist")
    assert.strictEqual(neighbourPage("posts/the-escapist", russian), "posts/the-escapist")
    assert.strictEqual(neighbourPage("russian/posts/index", russian), "posts/index")
    assert.strictEqual(neighbourPage("escapist", russian), undefined)
  })

  test("the address has no index and no raw Cyrillic", () => {
    assert.strictEqual(neighbourUrl("index"), "https://ru.sanch.pet/")
    assert.strictEqual(neighbourUrl("posts/index"), "https://ru.sanch.pet/posts/")
    assert.strictEqual(neighbourUrl("library/x", "en"), "https://sanch.pet/library/x")
  })

  test("a text finds its other language whichever of the two names it", () => {
    const own = new Set(["evergreen/thinking", "evergreen/quorum"])
    assert.strictEqual(
      counterpart("evergreen/thinking", "[[myshlenie]]", own, russian),
      "evergreen/myshlenie",
    )
    const english = new Map([["evergreen/thinking", { original: "[[myshlenie]]" }]])
    const ru = new Set(["evergreen/myshlenie", "posts/a"])
    assert.strictEqual(
      counterpart("evergreen/myshlenie", undefined, ru, english),
      "evergreen/thinking",
    )
    assert.strictEqual(counterpart("posts/a", undefined, ru, english), undefined)
  })
})

describe("the addresses of the texts that moved", () => {
  const taken = new Set(["index", "stream", "posts/index", "evergreen/thinking", "tags/focus"])
  const former = new Map([
    ["ru/index", "index"],
    ["en/index", "index"],
    ["en/stream", "stream"],
    ["ru/stream", "stream"],
  ])
  const moved = movedPages(russian, taken, former)

  test("every address a Russian text had leads to it", () => {
    for (const old of ["posts/the-escapist", "ru/posts/the-escapist", "en/posts/the-escapist"])
      assert.strictEqual(moved.get(old), "posts/the-escapist")
    assert.strictEqual(moved.get("ru/evergreen/two"), "evergreen/dve")
  })

  test("a tag only the Russian texts carry leads to its page there", () => {
    assert.strictEqual(moved.get("tags/развитие"), "tags/развитие")
    assert.strictEqual(moved.has("tags/focus"), false)
  })

  test("a page both sites have keeps its English addresses and gives up the Russian one", () => {
    assert.strictEqual(moved.has("stream"), false)
    assert.strictEqual(moved.has("en/stream"), false)
    assert.strictEqual(moved.get("ru/stream"), "stream")
    assert.strictEqual(moved.get("ru/index"), "index")
  })
})

describe("what is counted", () => {
  test("the Russian site under /ru, a local build not at all", () => {
    assert.strictEqual(countedPath("sanch.pet", "/posts/a"), "/posts/a")
    assert.strictEqual(countedPath("ru.sanch.pet", "/posts/a"), "/ru/posts/a")
    assert.strictEqual(countedPath("localhost", "/posts/a"), undefined)
  })
})
