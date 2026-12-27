import type { Element, ElementContent, Root } from "hast"
import { visit } from "unist-util-visit"
import type { Language } from "./languages"

const HEADING: Record<Language, string> = { ru: "Примечания", en: "Notes" }
const BACK: Record<Language, (n: string) => string> = {
  ru: (n) => `Вернуться к сноске ${n}`,
  en: (n) => `Back to reference ${n}`,
}

const isBackref = (node: ElementContent) =>
  node.type === "element" && "dataFootnoteBackref" in node.properties

// A note's text, apart from the way back to its mark, is one span, as an entry of the Sources
// list is: the mark of the item a reader came to underlines it line by line.
function entry(children: ElementContent[]): ElementContent[] {
  const end = children.findIndex(isBackref)
  const text: Element = {
    type: "element",
    tagName: "span",
    properties: { className: ["entry"] },
    children: children.slice(0, end < 0 ? children.length : end),
  }
  // The space before the way back is not the note's text: left inside, it would be underlined.
  const last = text.children.at(-1)
  const rest = end < 0 ? [] : children.slice(end)
  if (!rest.length || last?.type !== "text" || last.value === last.value.trimEnd()) {
    return [text, ...rest]
  }
  const space = last.value.slice(last.value.trimEnd().length)
  last.value = last.value.trimEnd()
  if (!last.value) text.children.pop()
  return [text, { type: "text", value: space }, ...rest]
}

// remark-gfm labels the list in English, with a heading for screen readers only; under a text the
// list has to be told from the Sources list, so the heading is shown, in the page's language.
export function labelFootnotes(tree: Root, lang: Language | undefined) {
  visit(tree, "element", (node: Element) => {
    const back = node.properties.ariaLabel
    if ("dataFootnoteBackref" in node.properties && typeof back === "string") {
      node.properties.ariaLabel = BACK[lang ?? "en"](back.replace(/^\D*/, ""))
    }
    if (node.tagName === "li" && String(node.properties.id).startsWith("user-content-fn-")) {
      for (const child of node.children) {
        if (child.type === "element" && child.tagName === "p")
          child.children = entry(child.children)
      }
    }
    if (node.tagName !== "section" || !("dataFootnotes" in node.properties)) return
    const heading = node.children.find(
      (child): child is Element => child.type === "element" && child.tagName === "h2",
    )
    if (!heading) return
    const classes = heading.properties.className
    const kept = Array.isArray(classes) ? classes.filter((name) => name !== "sr-only") : []
    heading.properties.className = kept.length ? kept : undefined
    heading.children = [{ type: "text", value: HEADING[lang ?? "en"] }]
  })
}
