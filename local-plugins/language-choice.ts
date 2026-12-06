const STORAGE_KEY = "garden-russian"

export function rememberRussian(shown: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, shown ? "1" : "0")
  } catch {}
}

// The reader's own choice from the toggle; else Russian is shown to a reader whose browser
// asks for it, or who is reading a Russian text right now.
export function russianShown(): boolean {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === "1" || saved === "0") return saved === "1"
  } catch {}
  return (
    document.documentElement.lang === "ru" ||
    navigator.languages.some((lang) => lang.split("-")[0] === "ru")
  )
}

export function showRussian(shown: boolean) {
  document.documentElement.toggleAttribute("data-russian", shown)
}
