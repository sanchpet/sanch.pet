import { seeded, wobble } from "./hand"

const svg = (viewBox: string, path: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${viewBox}' preserveAspectRatio='none'>${path}</svg>`,
  )}")`

// One stroke of the marker, stretched under each line of the item (DESIGN.md, marker-orange).
const MARKER_ORANGE = "#E0661A"
const STROKE = svg(
  "0 0 700 6",
  `<path d='${wobble(seeded(183), [0, 3], [700, 3], 1.2)}' fill='none' stroke='${MARKER_ORANGE}' stroke-width='1.8' stroke-linecap='round' vector-effect='non-scaling-stroke'/>`,
)

// The way back, in pencil: the arrow of a browser's Back, drawn by hand.
const rnd = seeded(184)
const shaft = wobble(rnd, [20, 12], [4, 12], 0.7)
const head = wobble(rnd, [10, 6], [4, 12], 0.5) + wobble(rnd, [4, 12], [10, 18], 0.5, false)
const BACK = svg(
  "0 0 24 24",
  `<path d='${shaft}${head}' fill='none' stroke='black' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/>`,
)

const LISTS = ":is(.sources, section.footnotes)"

// The mark is a class the script keeps on one item at most. :target would be a second mark the
// script cannot move: the router changes the address with pushState, which leaves it in place.
export const ARRIVAL_CSS = `
${LISTS} li.arrived {
  position: relative;
}
${LISTS} li.arrived .entry {
  padding-bottom: 0.12em;
  background: ${STROKE} 0 100% / 100% 6px no-repeat;
  -webkit-box-decoration-break: clone;
  box-decoration-break: clone;
}
/* Out of the flow, in the margin left of the item's number, so the list does not move. That
   margin lies under the left sidebar, a sticky layer (z-index 1) as tall as the screen, which
   would take the pointer. */
.arrival-back {
  position: absolute;
  z-index: 2;
  top: calc((1lh - 1.4rem) / 2);
  right: calc(100% + 1.7rem);
  width: 1.4rem;
  font: inherit;
  height: 1.4rem;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: var(--dark);
  -webkit-mask: ${BACK} center / 100% 100% no-repeat;
  mask: ${BACK} center / 100% 100% no-repeat;
  opacity: 0.7;
  cursor: pointer;
}
.arrival-back:is(:hover, :focus-visible) {
  opacity: 1;
  background: var(--secondary);
}
/* No margin at this width (as for the contents strip): the arrow takes the number's place. */
@media (max-width: 1200px) {
  .arrival-back {
    right: 100%;
  }
  ${LISTS} li.arrived:has(> .arrival-back)::marker {
    color: transparent;
  }
}
`
