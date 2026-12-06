import { rememberRussian, russianShown, showRussian } from "./language-choice"

document.addEventListener("nav", () => {
  // A reader who opens a Russian text reads Russian: the lists show it from then on.
  if (document.documentElement.lang === "ru" && russianShown()) rememberRussian(true)
  const shown = russianShown()
  showRussian(shown)
  for (const button of document.querySelectorAll<HTMLButtonElement>(".russian-toggle")) {
    button.setAttribute("aria-pressed", String(shown))
    const onClick = () => {
      const next = button.getAttribute("aria-pressed") !== "true"
      rememberRussian(next)
      showRussian(next)
      button.setAttribute("aria-pressed", String(next))
    }
    button.addEventListener("click", onClick)
    window.addCleanup(() => button.removeEventListener("click", onClick))
  }
})
