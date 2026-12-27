import { agree, cookieChoice, cookieFor, FLAG, TOGGLE } from "./optout"

const write = (choice: "t" | "f") =>
  (document.cookie = cookieFor(choice, location.hostname, location.protocol === "https:"))
const flagged = () => localStorage.getItem(FLAG) === "t"

// Storage can be closed to the page (a private window, a strict setting): count.js then counts
// as it always did.
try {
  const now = agree(cookieChoice(document.cookie), flagged())
  if (now.flagged) localStorage.setItem(FLAG, "t")
  else localStorage.removeItem(FLAG)
  if (now.cookie) write(now.cookie)
} catch {}

// count.js flips the flag when the page is opened at the toggle address; it runs after this
// module, so the cookie follows once it has.
export function followToggle() {
  if (location.hash !== TOGGLE) return
  try {
    write(flagged() ? "t" : "f")
  } catch {}
}
