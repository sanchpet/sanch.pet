import assert from "node:assert"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { describe, test } from "node:test"
import { fileTexts, plan, stamped } from "./filing"

describe("plan", () => {
  test("a card under sources/ goes to the section of its kind", () => {
    const { moves, taken } = plan([
      "sources/library/deep-work.md",
      "sources/courses/kleppmann.md",
      "library/index.md",
      "ru/posts/a.md",
    ])
    assert.deepStrictEqual(
      [...moves],
      [
        ["sources/library/deep-work.md", "library/deep-work.md"],
        ["sources/courses/kleppmann.md", "courses/kleppmann.md"],
      ],
    )
    assert.deepStrictEqual(taken, [])
  })

  test("what the owner writes is filed the same way, a page beside it stays", () => {
    const { moves } = plan(["writings/posts/a.md", "writings/notes/index.md", "stream.md"])
    assert.deepStrictEqual(
      [...moves],
      [
        ["writings/posts/a.md", "posts/a.md"],
        ["writings/notes/index.md", "notes/index.md"],
      ],
    )
  })

  test("a page already at the address is not overwritten", () => {
    const { moves, taken } = plan(["sources/library/x.md", "library/x.md"])
    assert.strictEqual(moves.size, 0)
    assert.deepStrictEqual(taken, ["library/x.md"])
  })
})

describe("stamped", () => {
  test("the day goes into the frontmatter, the text stays as written", () => {
    assert.strictEqual(
      stamped("---\ntype: book\n---\n\nText --- with a rule.\n", "2026-12-05T15:12:43+00:00"),
      '---\ntype: book\noriginal_changed: "2026-12-05T15:12:43+00:00"\n---\n\nText --- with a rule.\n',
    )
  })

  test("no day or no frontmatter leaves the note alone", () => {
    assert.strictEqual(stamped("---\ntype: book\n---\n", undefined), "---\ntype: book\n---\n")
    assert.strictEqual(stamped("Text.\n", "2026-12-05"), "Text.\n")
  })
})

describe("fileTexts", () => {
  const checkout = (files: Record<string, string>) => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "sources-"))
    for (const [file, text] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true })
      fs.writeFileSync(path.join(root, file), text)
    }
    return root
  }

  test("moves the cards and leaves the rest of the checkout alone", () => {
    const root = checkout({
      "sources/library/deep-work.md": "---\ntype: book\n---\n",
      "ru/posts/a.md": "---\ntype: post\n---\n",
    })
    fileTexts(root, () => "2026-12-05T15:12:43+00:00")
    assert.strictEqual(fs.existsSync(path.join(root, "sources/library/deep-work.md")), false)
    assert.strictEqual(
      fs.readFileSync(path.join(root, "library/deep-work.md"), "utf8"),
      '---\ntype: book\noriginal_changed: "2026-12-05T15:12:43+00:00"\n---\n',
    )
    assert.strictEqual(
      fs.readFileSync(path.join(root, "ru/posts/a.md"), "utf8"),
      "---\ntype: post\n---\n",
    )
  })

  test("stops when a card would land on an existing one", () => {
    const root = checkout({ "sources/library/x.md": "a", "library/x.md": "b" })
    assert.throws(() => fileTexts(root), /library\/x\.md/)
    assert.strictEqual(fs.readFileSync(path.join(root, "library/x.md"), "utf8"), "b")
  })
})
