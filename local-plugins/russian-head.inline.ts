import { russianShown, showRussian } from "./language-choice"

// In the head, before the page is drawn: a list must not flash its Russian lines and drop them.
showRussian(russianShown())
