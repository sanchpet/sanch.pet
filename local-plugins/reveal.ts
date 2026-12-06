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

interface Part {
  children: ElementContent[]
  word?: Element
}
const BREAK = Symbol("line break")
const space = (): ElementContent => ({ type: "text", value: " " })
const isBlank = (node: ElementContent): boolean => node.type === "text" && !node.value.trim()

function tokensOf(line: ElementContent[]): (ElementContent | typeof BREAK)[] {
  return line.flatMap((node): (ElementContent | typeof BREAK)[] => {
    if (node.type === "element" && node.tagName === "br") return [BREAK]
    if (node.type !== "text" || !node.value.includes("\n")) return [node]
    const tokens: (ElementContent | typeof BREAK)[] = []
    node.value.split("\n").forEach((value, i) => {
      if (i) tokens.push(BREAK)
      if (value) tokens.push({ type: "text", value })
    })
    return tokens
  })
}

// A click on a highlighted word shows the piece that follows it. A piece ends at its word, or at
// the end of the word's line where the author broke the line there: the words after the click
// then come out with it.
function partsOf(line: ElementContent[]): Part[] {
  const parts: Part[] = [{ children: [] }]
  // What follows the last word: it belongs to that piece only if its line ends first.
  let tail: ElementContent[] = []
  for (const token of tokensOf(line)) {
    const part = parts[parts.length - 1]
    if (token === BREAK) {
      if (!part.word) part.children.push(space())
      else {
        part.children.push(...tail)
        tail = []
        parts.push({ children: [space()] })
      }
    } else if (!part.word) {
      part.children.push(token)
      if (isHighlight(token)) part.word = token
    } else if (isHighlight(token)) {
      parts.push({ children: [...tail, token], word: token })
      tail = []
    } else tail.push(token)
  }
  if (tail.length) parts.push({ children: tail })
  if (parts[parts.length - 1].children.every(isBlank)) parts.pop()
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
    for (const { word } of parts.slice(0, -1)) word!.properties.className = [TRIGGER]
    word.properties = { className: [TRIGGER], dataReveal: id }
    word = undefined
    parent.children[index] = {
      type: "element",
      tagName: "p",
      properties: { id, className: [REVEAL], hidden: true, ariaLive: "polite" },
      children: parts.map(({ children }) => ({
        type: "element",
        tagName: "span",
        properties: { className: [PART], hidden: true },
        children,
      })),
    }
    return "skip"
  })
}
