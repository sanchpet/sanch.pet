import { FROM_TEXT, backLabel, cameFromText, itemAt } from "./arrival"

const ITEMS = ".sources li, section.footnotes li"
const MARKS = "a[data-footnote-ref], a.citation"
let back: HTMLButtonElement | undefined
let followed: HTMLAnchorElement | undefined

function backButton(): HTMLButtonElement {
  if (!back) {
    back = document.createElement("button")
    back.type = "button"
    back.className = "arrival-back"
    back.addEventListener("click", (e) => {
      // From the keyboard, focus goes back with the reader, to the mark it left.
      const mark = e.detail === 0 ? followed : undefined
      if (mark)
        window.addEventListener("popstate", () => mark.focus({ preventScroll: true }), {
          once: true,
        })
      history.back()
    })
  }
  back.setAttribute("aria-label", backLabel(document.documentElement.lang))
  return back
}

// The item a reader came to from a mark in the text is the one marked item of the page, and
// carries the way back while there is a place in the text to go back to.
function mark(): HTMLElement | undefined {
  const id = itemAt(window.location.hash)
  const named = id ? document.getElementById(id) : null
  const item = named?.matches(ITEMS) ? named : undefined
  for (const other of document.querySelectorAll("li.arrived")) {
    if (other !== item) other.classList.remove("arrived")
  }
  item?.classList.add("arrived")
  if (item && cameFromText(history.state)) {
    if (backButton().parentElement !== item) item.prepend(backButton())
  } else {
    back?.remove()
  }
  return item
}

document.addEventListener("nav", () => {
  mark()
  const onClick = (e: MouseEvent) => {
    const link = (e.target as Element).closest?.<HTMLAnchorElement>(MARKS)
    // After the router has handled the click and set the address.
    window.setTimeout(() => {
      if (link && link.hash === window.location.hash && !cameFromText(history.state)) {
        history.replaceState({ ...history.state, [FROM_TEXT]: true }, "")
      }
      const item = mark()
      if (link && item) followed = link
      // A mark followed from the keyboard leaves focus in the text, a screen away from the item.
      if (link && item && e.detail === 0) back?.focus({ preventScroll: true })
    })
  }
  document.addEventListener("click", onClick)
  window.addEventListener("hashchange", mark)
  window.addEventListener("popstate", mark)
  window.addCleanup(() => {
    document.removeEventListener("click", onClick)
    window.removeEventListener("hashchange", mark)
    window.removeEventListener("popstate", mark)
  })
})
