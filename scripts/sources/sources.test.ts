import assert from "node:assert"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { describe, test } from "node:test"
import { fileSources, plan, stamped } from "./sources"

describe("plan", () => {
  test("a card under sources/ goes to the same section of the English tree", () => {
    const { moves, taken } = plan([
      "sources/library/deep-work.md",
      "sources/courses/kleppmann.md",
      "en/library/index.md",
      "ru/posts/a.md",
    ])
    assert.deepStrictEqual(
      [...moves],
      [
        ["sources/library/deep-work.md", "en/library/deep-work.md"],
        ["sources/courses/kleppmann.md", "en/courses/kleppmann.md"],
      ],
    )
    assert.deepStrictEqual(taken, [])
  })

  test("a card already in the tree is a second record of the source", () => {
    const { moves, taken } = plan(["sources/library/x.md", "en/library/x.md"])
    assert.strictEqual(moves.size, 0)
    assert.deepStrictEqual(taken, ["en/library/x.md"])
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

describe("fileSources", () => {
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
    fileSources(root, () => "2026-12-05T15:12:43+00:00")
    assert.strictEqual(fs.existsSync(path.join(root, "sources/library/deep-work.md")), false)
    assert.strictEqual(
      fs.readFileSync(path.join(root, "en/library/deep-work.md"), "utf8"),
      '---\ntype: book\noriginal_changed: "2026-12-05T15:12:43+00:00"\n---\n',
    )
    assert.strictEqual(
      fs.readFileSync(path.join(root, "ru/posts/a.md"), "utf8"),
      "---\ntype: post\n---\n",
    )
  })

  test("stops when a card would land on an existing one", () => {
    const root = checkout({ "sources/library/x.md": "a", "en/library/x.md": "b" })
    assert.throws(() => fileSources(root), /en\/library\/x\.md/)
    assert.strictEqual(fs.readFileSync(path.join(root, "en/library/x.md"), "utf8"), "b")
  })
})
