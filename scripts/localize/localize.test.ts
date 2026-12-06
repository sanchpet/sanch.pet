import assert from "node:assert"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { describe, test } from "node:test"
import { frontmatterOf } from "../../local-plugins/frontmatter"
import { localized, localizeTexts, plan } from "./localize"

const note = (fm: string, body = "") => `---\n${fm}\n---\n${body}`

describe("localized", () => {
  test("a field with the language suffix becomes the field of the other card", () => {
    assert.deepStrictEqual(
      localized(
        {
          type: "book",
          aliases: ["Deep Work"],
          author: "Кэл Ньюпорт",
          author_en: "Cal Newport",
          description: "Способность",
          description_en: "The ability",
          translation_en: "machine",
          status: "done",
          timed: true,
        },
        "en",
      ),
      {
        type: "book",
        aliases: ["Deep Work"],
        author: "Cal Newport",
        description: "The ability",
        translation: "machine",
      },
    )
  })

  test("the title is the original's unless the card gives one for the language", () => {
    const card = localized(
      { type: "book", aliases: ["Надзирать и наказывать"], aliases_en: ["Discipline and Punish"] },
      "en",
    )
    assert.deepStrictEqual(card?.aliases, ["Discipline and Punish"])
  })

  test("a draft's card is a draft", () => {
    assert.strictEqual(localized({ type: "book", draft: true, author_en: "A" }, "en")?.draft, true)
  })

  test("a card with no words for the language gives no card", () => {
    assert.strictEqual(localized({ type: "book", author: "А", author_en: null }, "en"), undefined)
    assert.strictEqual(localized({ type: "book", author_en: "A" }, "ru"), undefined)
  })
})

describe("plan", () => {
  test("a source card is written at the same path in the other language", () => {
    const cards = plan(new Map([["ru/library/deep-work.md", note("type: book\nauthor_en: Cal")]]))
    assert.deepStrictEqual([...cards.keys()], ["en/library/deep-work.md"])
    assert.deepStrictEqual(frontmatterOf(cards.get("en/library/deep-work.md")!), {
      type: "book",
      author: "Cal",
    })
  })

  test("the card carries the day its original last changed", () => {
    const cards = plan(
      new Map([["ru/library/deep-work.md", note("type: book\nauthor_en: Cal")]]),
      (file) => (file === "ru/library/deep-work.md" ? "2026-12-05T15:12:43+00:00" : undefined),
    )
    assert.strictEqual(
      frontmatterOf(cards.get("en/library/deep-work.md")!)?.original_changed,
      "2026-12-05T15:12:43+00:00",
    )
  })

  test("an English original is written into Russian the same way", () => {
    const cards = plan(new Map([["en/library/x.md", note("type: book\nauthor_ru: Кэл")]]))
    assert.deepStrictEqual([...cards.keys()], ["ru/library/x.md"])
  })

  test("a card file that exists is left alone", () => {
    const notes = new Map([
      ["ru/library/misbehaving.md", note("type: book\nauthor_en: Richard Thaler")],
      ["en/library/misbehaving.md", note("type: book", "\n## Brief takeaways\n")],
    ])
    assert.strictEqual(plan(notes).size, 0)
  })

  test("a text is never written from fields: its translation is a text of its own", () => {
    const notes = new Map([["ru/posts/a.md", note("type: post\ndescription_en: About")]])
    assert.strictEqual(plan(notes).size, 0)
  })
})

describe("localizeTexts", () => {
  test("writes the cards into the checkout and touches nothing else", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "localize-"))
    fs.mkdirSync(path.join(root, "ru/library"), { recursive: true })
    const original = note("type: book\ndescription_en: 'A rare skill: focus'")
    fs.writeFileSync(path.join(root, "ru/library/deep-work.md"), original)
    localizeTexts(root)
    assert.strictEqual(
      fs.readFileSync(path.join(root, "ru/library/deep-work.md"), "utf8"),
      original,
    )
    const card = fs.readFileSync(path.join(root, "en/library/deep-work.md"), "utf8")
    assert.deepStrictEqual(frontmatterOf(card), {
      type: "book",
      description: "A rare skill: focus",
    })
  })
})
