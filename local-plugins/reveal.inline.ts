// A marked word becomes a button here, so without scripts it is plain text and the line it
// would show stays out of the page.
function arm(word: HTMLElement) {
  const button = document.createElement("button")
  button.type = "button"
  button.className = word.className
  if (word.dataset.reveal) button.dataset.reveal = word.dataset.reveal
  button.append(...word.childNodes)
  word.replaceWith(button)
  button.addEventListener(
    "click",
    () => {
      const line = button.dataset.reveal
        ? document.getElementById(button.dataset.reveal)
        : button.closest<HTMLElement>(".reveal")
      const part = line?.querySelector<HTMLElement>(".reveal-part[hidden]")
      if (!line || !part) return
      line.hidden = false
      part.hidden = false
      // The word has said its piece and goes back to being text.
      const focused = document.activeElement === button
      const spent = document.createElement("span")
      spent.append(...button.childNodes)
      button.replaceWith(spent)
      if (!focused) return
      const next = part.querySelector<HTMLElement>("button.reveal-trigger")
      if (!next) line.tabIndex = -1
      ;(next ?? line).focus()
    },
    { once: true },
  )
}

document.addEventListener("nav", () => {
  document.querySelectorAll<HTMLElement>("span.reveal-trigger").forEach(arm)
})
