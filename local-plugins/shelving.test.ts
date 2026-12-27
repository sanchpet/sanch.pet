import test, { describe } from "node:test"
import assert from "node:assert"
import type { BasesEntry } from "@quartz-community/bases-page"
import { ranked, writingsOf, type Shelved } from "./bookcase/shelving"

const book = (slug: string, properties: Record<string, unknown>): Shelved => ({
  entry: { slug, title: slug, properties, fileProperties: {}, formulaValues: {} } as BasesEntry,
  foreign: false,
})
const order = (books: Shelved[]) => ranked(books).map((b) => b.entry.slug)

describe("the order of books", () => {
  test("the most written about stands first", () => {
    const books = [
      book("none", { author: "A", finished: "2026-12-26" }),
      book("one", { author: "Z", writings: 1 }),
      book("four", { author: "M", writings: 4, finished: "2026-01-01" }),
    ]
    assert.deepStrictEqual(order(books), ["four", "one", "none"])
  })

  test("equal in writings, the one finished last comes first and the undated after the dated", () => {
    const books = [
      book("undated", { author: "A" }),
      book("november", { author: "B", finished: "2026-11-22" }),
      book("december", { author: "C", finished: new Date("2026-12-26") }),
    ]
    assert.deepStrictEqual(order(books), ["december", "november", "undated"])
  })

  test("the author decides last", () => {
    const books = [book("b", { author: "Thaler" }), book("a", { author: "[[Arendt]]" })]
    assert.deepStrictEqual(order(books), ["a", "b"])
  })

  test("a count that is not a number is no count", () => {
    assert.strictEqual(writingsOf(book("x", { writings: "4" })), 0)
  })
})
