// The item of the Sources or the Notes list a page address names, if it names one.
export function itemAt(hash: string): string | undefined {
  let id: string
  try {
    id = decodeURIComponent(hash.slice(1))
  } catch {
    return undefined
  }
  return hash.startsWith("#") && /^(source-[1-9]\d*|user-content-fn-.+)$/.test(id) ? id : undefined
}

// What the router's history entry carries once a reader has followed a mark in the text to
// its item: only then is there a place in the text to go back to.
export const FROM_TEXT = "fromText"
export const cameFromText = (state: unknown): boolean =>
  typeof state === "object" &&
  state !== null &&
  (state as Record<string, unknown>)[FROM_TEXT] === true

export const backLabel = (lang: string): string =>
  lang.toLowerCase().startsWith("ru") ? "Назад к тексту" : "Back to the text"
