import assert from "node:assert"
import { describe, test } from "node:test"
import type { Element, ElementContent, Root } from "hast"
import { PART, REVEAL, TRIGGER, hideAsides } from "./reveal"

const el = (
  tagName: string,
  properties: Element["properties"],
  ...children: ElementContent[]
): Element => ({ type: "element", tagName, properties, children })
const text = (value: string): ElementContent => ({ type: "text", value })
const mark = (word: string) => el("span", { className: ["text-highlight"] }, text(word))
const aside = (...line: ElementContent[]) =>
  el(
    "blockquote",
    { className: ["callout", "reveal"], dataCallout: "reveal" },
    el("div", { className: ["callout-title"] }, el("p", {}, text("Reveal"))),
    el("div", { className: ["callout-content"] }, el("p", {}, ...line)),
  )
const root = (...children: Element[]): Root => ({ type: "root", children })
const said = (node: ElementContent): string =>
  node.type === "text"
    ? node.value
    : node.type === "element"
      ? node.children.map(said).join("")
      : ""

describe("hideAsides", () => {
  test("the word before the callout shows a line cut after each marked word", () => {
    const word = mark("I am")
    const tree = root(
      el("p", {}, word, text(" Aleksandr.")),
      aside(text("Not as "), mark("important"), text(" as the "), mark("offer"), text(" made.")),
    )
    hideAsides(tree)
    const line = tree.children[1] as Element
    assert.strictEqual(line.tagName, "p")
    assert.deepStrictEqual(line.properties.className, [REVEAL])
    assert.strictEqual(line.properties.hidden, true)
    assert.deepStrictEqual(word.properties, {
      className: [TRIGGER],
      dataReveal: line.properties.id,
    })
    const parts = line.children as Element[]
    assert.deepStrictEqual(parts.map(said), ["Not as important", " as the offer", " made."])
    assert.ok(parts.every((part) => part.properties.hidden === true))
    assert.ok(parts.every((part) => (part.properties.className as string[])[0] === PART))
    const held = parts.slice(0, 2).map((part) => part.children.at(-1) as Element)
    assert.ok(held.every((trigger) => (trigger.properties.className as string[])[0] === TRIGGER))
  })

  test("where the line is broken after a word, the rest of that line comes out with it", () => {
    const tree = root(
      el("p", {}, mark("I am")),
      aside(
        text("Not as "),
        mark("important"),
        text("\nas I can "),
        mark("offer"),
        text(" you\nfor coming."),
      ),
    )
    hideAsides(tree)
    const parts = (tree.children[1] as Element).children as Element[]
    assert.deepStrictEqual(parts.map(said), [
      "Not as important",
      " as I can offer you",
      " for coming.",
    ])
    const words = parts.flatMap((part) => part.children).filter((node) => node.type === "element")
    assert.deepStrictEqual(words.map(said), ["important", "offer"])
    assert.ok(words.every((word) => (word as Element).properties.className + "" === TRIGGER))
  })

  test("a marked word that ends the line holds nothing back and stays a highlight", () => {
    const last = mark("end")
    const tree = root(el("p", {}, mark("word")), aside(text("The "), last))
    hideAsides(tree)
    const parts = (tree.children[1] as Element).children as Element[]
    assert.deepStrictEqual(parts.map(said), ["The end"])
    assert.deepStrictEqual(last.properties.className, ["text-highlight"])
  })

  test("with no word to click the callout stays as written", () => {
    const callout = aside(text("Kept."))
    const tree = root(el("p", {}, text("Plain.")), callout)
    hideAsides(tree)
    assert.strictEqual(tree.children[1], callout)
  })

  test("each callout takes its own word, and a page without one keeps its highlights", () => {
    const first = mark("one")
    const second = mark("two")
    const tree = root(el("p", {}, first), aside(text("A.")), el("p", {}, second), aside(text("B.")))
    hideAsides(tree)
    assert.strictEqual(first.properties.dataReveal, "reveal-1")
    assert.strictEqual(second.properties.dataReveal, "reveal-2")
    const plain = mark("kept")
    hideAsides(root(el("p", {}, plain)))
    assert.deepStrictEqual(plain.properties.className, ["text-highlight"])
  })
})
