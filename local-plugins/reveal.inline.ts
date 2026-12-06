// A marked word becomes a button here, so without scripts it is plain text and the line it
// would show stays out of the page.
const GAP = 12
// The balloon's tail keeps clear of the rounded corners.
const CORNER = 34

const wordOf = (line: HTMLElement) =>
  document.querySelector<HTMLElement>(`button[data-reveal="${line.id}"]`)

// The balloon hangs from the clicked word, over the text below it, and stays inside the column.
function hang(line: HTMLElement) {
  const word = wordOf(line)
  if (!word) return
  const column = (line.closest("article") ?? document.body).getBoundingClientRect()
  line.style.maxWidth = `${column.width}px`
  line.style.left = "0px"
  line.style.top = "0px"
  const origin = line.getBoundingClientRect()
  const at = word.getBoundingClientRect()
  const middle = at.left + at.width / 2
  const left = Math.max(column.left, Math.min(middle - CORNER, column.right - origin.width))
  line.style.left = `${left - origin.left}px`
  line.style.top = `${at.bottom + GAP - origin.top}px`
  const tail = Math.min(Math.max(middle - left, CORNER), Math.max(CORNER, origin.width - CORNER))
  line.style.setProperty("--reveal-tail", `${tail}px`)
}

function unfold(line: HTMLElement, shown: boolean) {
  line.hidden = !shown
  wordOf(line)?.setAttribute("aria-expanded", String(shown))
  if (shown) hang(line)
}

function button(word: HTMLElement): HTMLButtonElement {
  const made = document.createElement("button")
  made.type = "button"
  made.className = word.className
  made.append(...word.childNodes)
  word.replaceWith(made)
  return made
}

// The word in the text opens the balloon and closes it again.
function armWord(word: HTMLElement, line: HTMLElement) {
  const made = button(word)
  made.dataset.reveal = line.id
  made.setAttribute("aria-controls", line.id)
  made.setAttribute("aria-expanded", "false")
  made.addEventListener("click", () => {
    const first = line.querySelector<HTMLElement>(".reveal-part")
    if (first) first.hidden = false
    unfold(line, line.hidden)
  })
}

// A word inside the balloon brings out the next piece once and goes back to being text.
function armPiece(word: HTMLElement, line: HTMLElement) {
  const made = button(word)
  made.addEventListener(
    "click",
    () => {
      const part = line.querySelector<HTMLElement>(".reveal-part[hidden]")
      if (!part) return
      part.hidden = false
      const focused = document.activeElement === made
      const spent = document.createElement("span")
      spent.append(...made.childNodes)
      made.replaceWith(spent)
      hang(line)
      if (focused)
        (part.querySelector<HTMLElement>("button.reveal-trigger") ?? wordOf(line))?.focus()
    },
    { once: true },
  )
}

document.addEventListener("nav", () => {
  for (const word of document.querySelectorAll<HTMLElement>("span.reveal-trigger")) {
    const line = word.dataset.reveal
      ? document.getElementById(word.dataset.reveal)
      : word.closest<HTMLElement>(".reveal")
    if (!line) continue
    if (word.dataset.reveal) armWord(word, line)
    else armPiece(word, line)
  }
  const open = () => [...document.querySelectorAll<HTMLElement>(".reveal:not([hidden])")]
  const onResize = () => open().forEach(hang)
  const onKey = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return
    for (const line of open()) {
      const held = line.contains(document.activeElement)
      unfold(line, false)
      if (held) wordOf(line)?.focus()
    }
  }
  // On press, not on click: by the time a click arrives, a word inside the balloon has already
  // been swapped for text and would look like something outside it.
  const onPress = (event: PointerEvent) => {
    const at = event.target as Node
    for (const line of open()) {
      if (!line.contains(at) && !wordOf(line)?.contains(at)) unfold(line, false)
    }
  }
  document.addEventListener("pointerdown", onPress)
  window.addEventListener("resize", onResize)
  document.addEventListener("keydown", onKey)
  window.addCleanup(() => {
    window.removeEventListener("resize", onResize)
    document.removeEventListener("keydown", onKey)
    document.removeEventListener("pointerdown", onPress)
  })
})
