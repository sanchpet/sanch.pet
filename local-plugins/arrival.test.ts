import assert from "node:assert"
import { readFileSync } from "node:fs"
import test, { describe } from "node:test"
import { FROM_TEXT, backLabel, cameFromText, itemAt } from "./arrival"
import { ARRIVAL_CSS } from "./arrival-styles"
import { anchorOf } from "./citations"
import { SourceList } from "./sources"

describe("the item a page address names", () => {
  test("is an entry of the bibliography or a note, under the name its list gives it", () => {
    assert.strictEqual(itemAt(`#${anchorOf(3)}`), "source-4")
    assert.strictEqual(itemAt("#source-12"), "source-12")
    assert.strictEqual(itemAt("#user-content-fn-8"), "user-content-fn-8")
    assert.strictEqual(itemAt("#user-content-fn-%D0%B4%D0%B0"), "user-content-fn-да")
  })

  test("any other address names none", () => {
    const others = ["", "#", "#source-", "#source-0", "#source-4a", "#fn-1", "source-4"]
    for (const hash of [...others, "#user-content-fnref-8", "#user-content-fn-", "#source-%"]) {
      assert.strictEqual(itemAt(hash), undefined, hash)
    }
  })
})

describe("the mark on the item a reader came to", () => {
  // A page opened at an item's address, or reached by Back and Forward, has that item as
  // :target, and the router's pushState never moves it: a second citation followed then left
  // two items underlined, one by :target and one by the class.
  test("is the script's class alone, so one item at most carries it", () => {
    assert.doesNotMatch(ARRIVAL_CSS + String(SourceList().css), /:target/)
    assert.match(ARRIVAL_CSS, /:is\(\.sources, section\.footnotes\) li\.arrived \.entry \{/)
  })

  test("is one baked stroke in marker orange", () => {
    const rule = /li\.arrived \.entry \{[^}]*background: url\("data:image\/svg\+xml,([^"]*)"\)/
    const stroke = decodeURIComponent(rule.exec(ARRIVAL_CSS)?.[1] ?? "")
    assert.match(stroke, /<path d='M0 3Q[^']+ 700 3' fill='none' stroke='#E0661A'/)
  })
})

describe("the way back to the text", () => {
  test("is offered only on a history entry a mark in the text led to", () => {
    assert.strictEqual(cameFromText({ [FROM_TEXT]: true }), true)
    for (const state of [null, undefined, {}, { [FROM_TEXT]: "true" }, "fromText"]) {
      assert.strictEqual(cameFromText(state), false, JSON.stringify(state))
    }
  })

  test("is named in the page's language", () => {
    assert.strictEqual(backLabel("en"), "Back to the text")
    assert.strictEqual(backLabel("ru-RU"), "Назад к тексту")
    assert.strictEqual(backLabel(""), "Back to the text")
  })

  // The arrow stands in the left margin, which the sticky left sidebar covers: under it the
  // arrow is drawn but the sidebar takes every click.
  test("lies above the left sidebar, so the pointer reaches it", () => {
    const base = readFileSync(new URL("../quartz/styles/base.scss", import.meta.url), "utf8")
    const sidebar = /\.sidebar\.left \{\s*z-index: (\d+);/.exec(base)?.[1]
    const arrow = /\.arrival-back \{[^}]*\bz-index: (\d+);/.exec(ARRIVAL_CSS)?.[1]
    assert.ok(sidebar && arrow, "both layers name their place in the stack")
    assert.ok(Number(arrow) > Number(sidebar), `arrow ${arrow}, sidebar ${sidebar}`)
  })

  test("is drawn in pencil and stays out of the list's flow", () => {
    const rule = /\.arrival-back \{([^}]*)\}/.exec(ARRIVAL_CSS)?.[1] ?? ""
    assert.match(rule, /position: absolute;/)
    assert.match(rule, /background: var\(--dark\);/)
    const drawing = /mask: url\("data:image\/svg\+xml,([^"]*)"\)/.exec(rule)?.[1] ?? ""
    assert.match(decodeURIComponent(drawing), /<path d='M20 12Q[^']+' fill='none' stroke='black'/)
  })
})
