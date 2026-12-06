import type { Root } from "hast"
import type { QuartzComponent, QuartzComponentConstructor } from "../quartz/components/types"
import type { QuartzTransformerPlugin } from "../quartz/plugins/types"
import { hideAsides } from "./reveal"
// @ts-ignore
import script from "./reveal.inline"

export const RevealAsides: QuartzTransformerPlugin = () => ({
  name: "RevealAsides",
  htmlPlugins() {
    return [() => (tree: Root) => hideAsides(tree)]
  },
})

export const RevealScript = (() => {
  const Reveal: QuartzComponent = () => null
  Reveal.afterDOMLoaded = script
  Reveal.css = `
/* A word that holds a line back looks like text with a pencil dotted under it. */
button.reveal-trigger {
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  color: inherit;
  cursor: pointer;
  text-decoration: underline dotted var(--gray);
  text-decoration-thickness: 0.12em;
  text-underline-offset: 0.22em;
}
button.reveal-trigger:hover,
button.reveal-trigger:focus-visible {
  text-decoration-color: var(--secondary);
}
/* The page answers in a speech balloon drawn in pencil, in the hand of the margin notes. It hangs
   from the clicked word over the text below; the script says where the word is. */
article p.reveal {
  position: absolute;
  z-index: 5;
  box-sizing: border-box;
  width: max-content;
  margin: 0 !important;
  padding: 0.55rem 1.3rem 0.65rem;
  border: 1.5px solid var(--gray);
  /* Uneven, as a balloon drawn by hand; !important holds it against the focus ring's corners. */
  border-radius: 1.6rem 1.2rem 1.7rem 1.3rem / 1.3rem 1.7rem 1.2rem 1.6rem !important;
  background: var(--light);
  font-family: "Neucha", "Caveat", cursive;
  font-size: 1.35rem;
  line-height: 1.45;
  letter-spacing: 0.01em;
  transform-origin: var(--reveal-tail, 1.4rem) 0;
  animation: reveal-pop 0.18s ease-out;
}
button.reveal-trigger[aria-expanded="true"] {
  text-decoration-color: var(--secondary);
}
article p.reveal::before {
  content: "";
  position: absolute;
  top: -0.72rem;
  left: var(--reveal-tail, 1.4rem);
  width: 1.2rem;
  height: 1.2rem;
  border-top: 1.5px solid var(--gray);
  border-left: 1.5px solid var(--gray);
  background: var(--light);
  transform: translateX(-50%) rotate(45deg) skew(24deg, 24deg);
}
.reveal[hidden],
.reveal-part[hidden] {
  display: none !important;
}
.reveal-part {
  animation: reveal-in 0.6s ease-out;
}
@keyframes reveal-pop {
  from {
    opacity: 0;
    transform: scale(0.9);
  }
}
@keyframes reveal-in {
  from {
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .reveal-part,
  article p.reveal {
    animation: none;
  }
}
`
  return Reveal
}) satisfies QuartzComponentConstructor
