// Counts every page the reader opens, SPA navigations included, and fills the views line under
// an article. count.js reads its settings from window.goatcounter when it loads, so the setup
// import has to come first.
import "./goatcounter-setup.inline"
// The choice not to be counted, agreed between the two sites before count.js reads it.
import { followToggle } from "./optout.inline"
// @ts-ignore
import "./goatcounter/count.js"
import { countedPath, counterUrl, viewsLine } from "./analytics"

type GoatCounter = { count(vars: { path: string; referrer?: string }): void }
followToggle()

const counter = () => (window as unknown as { goatcounter?: GoatCounter }).goatcounter

// The first page keeps the browser's referrer (Telegram, a search engine); a page opened from
// inside the site names the page it was opened from.
let previous: string | undefined

async function fillViews(path: string) {
  const line = document.querySelector<HTMLElement>("[data-views]")
  if (!line) return
  const lang = document.documentElement.lang === "ru" ? "ru" : "en"
  try {
    // GoatCounter marks even its 404 ("no views yet") cacheable with no lifetime, so the browser
    // would keep showing nothing after the first views arrive.
    const res = await fetch(counterUrl(countedPath(location.hostname, path) ?? path), {
      cache: "no-cache",
    })
    if (!res.ok) return
    const text = viewsLine((await res.json()).count, lang)
    if (!text || location.pathname !== path) return
    line.textContent = text
    line.hidden = false
  } catch {
    // Blocked or offline: the article simply has no views line.
  }
}

document.addEventListener("nav", () => {
  const path = location.pathname
  const counted = countedPath(location.hostname, path)
  if (counted) {
    counter()?.count({ path: counted, ...(previous ? { referrer: previous } : {}) })
  }
  previous = location.href
  void fillViews(path)
})
