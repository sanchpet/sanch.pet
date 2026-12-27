import { entryAt } from "./citations"

// The entry a reader came to from a citation is marked. The router moves to an anchor of the
// same page with pushState, which leaves :target where it was, so the mark is a class.
function mark() {
  const id = entryAt(window.location.hash)
  for (const entry of document.querySelectorAll(".sources li.arrived")) {
    if (entry.id !== id) entry.classList.remove("arrived")
  }
  if (id) document.getElementById(id)?.classList.add("arrived")
}

document.addEventListener("nav", () => {
  mark()
  // After the router has handled the click and set the address.
  const afterClick = () => window.setTimeout(mark)
  document.addEventListener("click", afterClick)
  window.addEventListener("hashchange", mark)
  window.addEventListener("popstate", mark)
  window.addCleanup(() => {
    document.removeEventListener("click", afterClick)
    window.removeEventListener("hashchange", mark)
    window.removeEventListener("popstate", mark)
  })
})
