import type { Element, ElementContent, Root } from "hast"
import { visit } from "unist-util-visit"

export const REVEAL = "reveal"
export const PART = "reveal-part"
export const TRIGGER = "reveal-trigger"
const HIGHLIGHT = "text-highlight"

const classes = (node: Element): unknown[] =>
  Array.isArray(node.properties?.className) ? node.properties.className : []
const isHighlight = (node: ElementContent): node is Element =>
  node.type === "element" && node.tagName === "span" && classes(node).includes(HIGHLIGHT)
const isAside = (node: Element): boolean =>
  node.tagName === "blockquote" && node.properties?.dataCallout === REVEAL

// The callout's own paragraph, not the one its title is set in.
function paragraphOf(aside: Element): Element | undefined {
  let found: Element | undefined
  visit(aside, "element", (node: Element, _index, parent) => {
    if (found || node.tagName !== "p" || parent?.type !== "element") return
    if (classes(parent as Element).includes("callout-content")) found = node
  })
  return found
}

// The line is cut after each highlighted word: a click on the word shows the piece that follows.
function partsOf(line: ElementContent[]): ElementContent[][] {
  const parts: ElementContent[][] = [[]]
  for (const node of line) {
    parts[parts.length - 1].push(node)
    if (isHighlight(node)) parts.push([])
  }
  if (!parts[parts.length - 1].length) parts.pop()
  return parts
}

// A `[!reveal]` callout is a line the page keeps to itself: the highlighted word before it in the
// text is what a reader clicks to see it, and highlighted words inside it hold back the rest.
// With no word to click, the callout stays an ordinary one.
export function hideAsides(tree: Root): void {
  let word: Element | undefined
  let count = 0
  visit(tree, "element", (node: Element, index, parent) => {
    if (isHighlight(node)) {
      word = node
      return
    }
    if (!isAside(node) || index === undefined || !parent) return
    const line = paragraphOf(node)
    if (!word || !line) return "skip"
    const id = `${REVEAL}-${++count}`
    const parts = partsOf(line.children)
    for (const part of parts.slice(0, -1)) (part.at(-1) as Element).properties.className = [TRIGGER]
    word.properties = { className: [TRIGGER], dataReveal: id }
    word = undefined
    parent.children[index] = {
      type: "element",
      tagName: "p",
      properties: { id, className: [REVEAL], hidden: true, ariaLive: "polite" },
      children: parts.map((children) => ({
        type: "element",
        tagName: "span",
        properties: { className: [PART], hidden: true },
        children,
      })),
    }
    return "skip"
  })
}
