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
/* The line itself is in the hand of the margin notes. */
article p.reveal {
  font-family: "Neucha", "Caveat", cursive;
  font-size: 1.35rem;
  line-height: 1.45;
  letter-spacing: 0.01em;
}
/* Focus lands on the finished line so a keyboard keeps its place; the line is not a control. */
article p.reveal:focus-visible {
  outline: none;
}
.reveal[hidden],
.reveal-part[hidden] {
  display: none !important;
}
.reveal-part {
  animation: reveal-in 0.6s ease-out;
}
@keyframes reveal-in {
  from {
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .reveal-part {
    animation: none;
  }
}
`
  return Reveal
}) satisfies QuartzComponentConstructor
