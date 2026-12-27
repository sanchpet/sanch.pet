---
name: sanch.pet
description: A workbook on paper, typeset, with the owner's hand in the margins
colors:
  marker-red: "#EC0E16"
  marker-shadow: "#B3000E"
  contour-burgundy: "#5E0611"
  marker-orange: "#E0661A"
  steel-blue: "#1E3959"
  paper-cream: "#F5ECDC"
  page-edge: "#EFE6D4"
  ink: "#1B1A1C"
  ink-on-paper: "#2b2b2b"
  note-on-paper: "#6b6459"
  cover-forest: "#2F5D50"
  cover-brick: "#B8553A"
  cover-ochre: "#D9A441"
  cover-plum: "#5B3A5E"
  cover-sage: "#84A59D"
  cover-slate: "#284B63"
  cover-wine: "#8C2F39"
  band-paper: "#F3EAD8"
  band-sticker: "#F2B705"
  page-paper: "#FAF5E9"
  paper-rule: "#E3D9C4"
  ink-text: "#33302B"
  graphite: "#161819"
  graphite-rule: "#3B3832"
  chalk-note: "#A39B8C"
  chalk-text: "#DAD3C5"
  link-on-graphite: "#9DBADB"
  hover-on-graphite: "#E0B25A"
  italic-on-paper: "#2F5D50"
  bold-on-paper: "#A4452C"
  italic-on-graphite: "#9CC3B8"
  bold-on-graphite: "#EBA58C"
typography:
  hand:
    fontFamily: "Caveat, cursive"
    fontWeight: 700
  headline:
    fontFamily: "Literata"
    fontSize: "2.2rem"
    fontWeight: 600
  title:
    fontFamily: "Literata"
    fontSize: "1.6rem"
    fontWeight: 600
  body:
    fontFamily: "Literata"
    fontSize: "1.125rem"
    lineHeight: 1.65
  label:
    fontFamily: "Caveat, cursive"
    fontSize: "1.15rem"
    fontWeight: 700
  code:
    fontFamily: "IBM Plex Mono"
    fontSize: "0.9rem"
rounded:
  tag: "3px"
  control: "4px"
  popover: "6px"
  pill: "999px"
  hand-cut: "3px 5px 4px 6px"
components:
  bib:
    backgroundColor: "{colors.paper-cream}"
    textColor: "{colors.ink-on-paper}"
    rounded: "{rounded.hand-cut}"
    padding: "0.9rem 1.1rem 0.8rem"
  language-option-active:
    backgroundColor: "{colors.steel-blue}"
    textColor: "{colors.page-paper}"
    rounded: "{rounded.control}"
    padding: "0.1rem 0.45rem"
  popover:
    backgroundColor: "{colors.page-paper}"
    textColor: "{colors.ink-text}"
    rounded: "{rounded.popover}"
    padding: "0.6rem 0.8rem"
  tag:
    rounded: "{rounded.tag}"
    padding: "0 0.3rem"
---

# Design System: sanch.pet

## Overview

**Creative North Star: "The Engineer's Study, Drawn in a Workbook"**

The site is a workbook: printed text in a calm column, and next to it things drawn by hand. What is drawn is the furniture of a study. The library is a bookcase with nightstands beside it, the tech radar is an instrument with a round scope and a knob, the race calendar is a row of paper bibs pinned by their corners. Each is drawn the way an engineer sketches: a projection that is actually constructed, a contour, a label in handwriting. A drawing here explains or holds content; none is decoration.

The page is paper in the light theme and graphite in the dark one. The text is set in a book serif. The hand reaches the frame as the owner's marginal notes: pencil rules and underlines in place of straight lines, and the labels of blocks written in handwriting. Headings and running text stay typeset. One thing in the reading column is written by hand: a quotation, which the author uses for his own annotations, is set behind a pencil line in a hand that prints its letters (Neucha), as a note in the margin: an annotation runs to paragraphs, and the cursive of the labels is slow to read at that length. A callout stays typeset.

**Key Characteristics:**

- Text is typeset, objects are drawn. A module is an object from the study before it is a widget.
- Pencil for structure, marker for what carries meaning.
- Handwriting (Caveat) for anything written on a drawn object.
- Flat page. Depth comes from drawn projection, never from shadows on the page.
- The hand is reproducible: strokes are generated from a seed and baked into paths.

## Colors

One palette for the page and for what is drawn on it: paper and ink, steel blue for links, marker colours for meaning.

### Primary

- **Marker Red** (`marker-red`): the valve mark, a registered or finished race number, a star on the race map. It marks what the author has committed to or done. `marker-shadow` and `contour-burgundy` are its shading and its outline, and burgundy also outlines the radar's knob and stamps a finished race.

### Secondary

- **Marker Orange** (`marker-orange`): the line under the entry of a bibliography or the note a reader has just come to from its mark in the text. It also draws the stamp on the page of a text not written yet: a thing under way, as the reader's place is. It clears 3:1 on paper and on graphite, and like every marker colour it is the same in both themes.
- **Steel Blue** (`steel-blue`): links on paper, the ground of the link preview cards and the avatar, and the first of the book cover colours. On graphite a link is `link-on-graphite`. A link under the pointer turns `cover-wine` on paper and `hover-on-graphite` on graphite.

### Tertiary

- **Cover colours** (`steel-blue`, `cover-forest`, `cover-brick`, `cover-ochre`, `cover-plum`, `cover-sage`, `cover-slate`, `cover-wine`): the eight marker colours a book spine is drawn in when its card names none. Lettering on a spine is `ink` on a light cover and `paper-cream` on a dark one.

### Neutral

- **Paper Cream** (`paper-cream`): every paper object: a bib, a map marker, a radar blip label, the card title. `page-edge` is the cut of a book's pages; `band-paper` and `band-sticker` are the publisher's band and price sticker on a book not yet begun.
- **Ink on Paper** (`ink-on-paper`, `note-on-paper`): text on a cream object, main and secondary. Fixed in both themes, because the paper does not change with the theme.
- **Page** (`page-paper`, `graphite`): the ground, light and dark. The page is a lighter sheet than a paper object, so a bib or a marker still reads as a separate piece of paper on it.
- **Text** (`ink-text` and `ink` on paper, `chalk-text` and `paper-cream` on graphite): running text and headings. Secondary text is `note-on-paper` on paper and `chalk-note` on graphite; both clear 4.5:1 on their ground, because they are read as text.
- **Emphasis** (`italic-on-paper`, `bold-on-paper`, `italic-on-graphite`, `bold-on-graphite`): italic and bold in running text each carry a colour of their own, forest green and brick; inside a link the link colour stays. All four clear 4.5:1 on their ground.
- **Rules** (`paper-rule`, `graphite-rule`): hairlines of typeset controls: a tag, a popover, a table row.
- **Pencil** is not a fixed colour: it is the theme's text colour on the page's ground. A pencil drawing therefore inverts with the theme; a marker or paper object does not.

### Named Rules

**The Pencil Follows the Theme Rule.** Pencil strokes use the page's text colour and sit on the page's ground. Marker and paper keep their own colours in light and dark.

**The Red Means Done Rule.** Marker red is spent on commitment and completion, plus the mark itself. It is not an accent for links, buttons or headings.

**The Highlighter Rule.** Selected text and a marked passage are washed in the price sticker's yellow, as a highlighter would.

## Typography

**Hand:** Caveat at a single static weight, 700, served from the site; whatever weight a rule asks for, it renders at 700.
**Text and headings:** Literata, a book serif with Cyrillic. **Code:** IBM Plex Mono.

**Character:** a printed page annotated by its owner. Literata carries reading; Caveat carries what the hand wrote, on an object or in the margin.

The roman Literata faces are preloaded with `font-display: block`: the text waits for them rather than being drawn in another face and rewrapped. The other faces swap in, over local faces scaled to take the same room (`local-plugins/fonts.ts`, numbers from `brand/src/fallback_metrics.py`): Times New Roman and Courier New, their Liberation and Tinos/Cousine twins on Linux, Noto Serif and Droid Sans Mono on Android.

The wait is capped at 1 s after the first frame. A page whose roman faces have not come by then stays in the fallback, which the hidden text is already laid out in, so nothing moves; the next page of the session gets Literata from the cache. Without JS the browser's own 3 s hold applies. A cover's box is sized from its proportions before the image loads, for the same reason.

### Hierarchy

- **Headline** (600, 2.2rem): the note's own title, underlined in pencil.
- **Title** (600; h2 1.6rem, h3 1.3rem, h4 and below 1.125rem): section headings in the column.
- **Body** (400, 1.125rem, line-height 1.65): running text. The annotation under a title is body italic. One line of the source is one paragraph, as in Obsidian, with the usual space between paragraphs. A page whose frontmatter says `indent: true` opens each paragraph that follows another with a 1.5em red line instead; it suits long continuous prose, and on a page of short lines and lists it looks clipped, so it is off by default. Indexes and module pages keep Markdown's own line joining.
- **Drop cap** (Literata 400, ink): the first letter of a post or an evergreen note drops three lines, two below 600px, as a chapter opens in a book. Once per text, on the first paragraph of the text proper: after an epigraph, and after a short preface closed by a rule (a translator's note beside the cover). A text that opens with a heading, a list, a quotation mark, a dash, a link or a paragraph under 200 characters goes without one, and so do stream notes, indexes, module pages and previews. Browsers without `initial-letter` (Firefox) show the plain opening.
- **Label** (Caveat 700, 1.15rem): the names of the note's fields and the days of the stream. The labels of the right column's blocks are Caveat at 1.45rem, the heading of the sources list at 1.7rem.
- **Hand on objects** (Caveat 700): a bib number at 4.2rem, a bib name at 1.6rem, a module's drawn heading at 1.7rem, labels inside drawings at their drawn size.

### Named Rules

**The Written-On Rule.** Caveat appears where something is written on a drawn object and where the owner labelled a block in the margin. Headings of the text and running text are never set in it.

## Layout

A single reading column. On a wide screen the left 320px column keeps the text centred and is empty but for a note's contents, drawn as dashes at its inner edge; the graph and backlinks stand in a 320px column on the right. Between 800px and 1200px the page is one column with the right column's content under the text; below 800px the same, with 2rem above the header. The header row holds the logo, and the theme toggle at its right end. A note marked as a landing page is one column of at most 800px with no sidebars.

The fonts are set by the fonts plugin in `quartz.config.yaml`, not by the theme block. The garden's own CSS is emitted inside a cascade layer while the core's base rules are not, so an override of a base rule carries the important flag.

A drawing takes the column's width; the bookcase, on a page whose right column is empty, takes that column too and stops 2rem short of its edge. On a narrow screen it keeps a minimum width of 720px and scrolls sideways inside its own box, because shrunk further its labels cannot be read.

A picture stands in the column, centred, at the width the note gives it. One whose caption ends in `|right` (`![[picture|caption|right|220]]`) stands at the column's right instead, at most 45% of it and 20rem, and the text wraps it; a second-level heading after it starts below it (and only after it, so a heading beside the cover stays put). Below 600px it takes the column again. Obsidian reads the same marker through a snippet in the vault, so the note looks there as it will here.

Every raster picture of a text, a cover included, is printed in black and white with a fine grain, as a photograph pasted into a workbook: colour on the page belongs to what is drawn in marker. The texts keep the colour original; the build prints it (`scripts/prints`), with the same grain on every build, so the page, the stream and the link preview show one print. A picture keeps its colour where the note asks: `|color` in its embed, `cover-color: true` for the cover. Drawings (SVG) and the covers of books in the library are never printed: a drawing already carries the site's palette, and a book is found on the shelf by its cover. A picture asked in colour anywhere stays in colour everywhere.

Such a print is pasted in, not set: photo paper (`#fbf8f1`, 0.5rem) round it in both themes, the shadow of a sheet lifted off the page, two strips of the translation slip's tape over its top corners, and a tilt of 0.6 to 1.6 degrees either way, seeded by the picture's path so it never changes between builds (`PrintFrame`). The cover is pasted in the same way.

## Elevation & Depth

The page is flat. Shadows exist only under things that float over it for a moment: a footnote tooltip (`0 6px 24px rgba(0,0,0,0.15)`), and a book pulled out of the case. Depth inside a module is drawn: the bookcase is in parallel projection with the shelf running at 18°, faces are outlined, and shade is pencil hatching at half opacity.

**The Drawn Depth Rule.** A module shows depth by construction and hatching. A box-shadow on a card or a panel is not part of this system.

## Shapes

Typeset controls are small and nearly square: 3px on a tag, 4px on the language option, 6px on a popover, a full pill on a status. Paper objects are cut by hand: a bib's corners are `3px 5px 4px 6px`, it lies rotated by under a degree, alternately left and right, and straightens when pointed at.

Straight lines of the frame are pencil strokes: the rule between sections, the underline of a note's title, the line down the margin of a quotation. Each is one baked stroke used as a mask over the text colour.

Drawn strokes are generated. A line from one point to another drifts off the straight by a set amplitude (0.4 to 0.9 units in the existing drawings) from a seeded random source, so the same drawing comes out the same on every build, and the result is baked into SVG paths. Pencil outlines are 0.8 to 1.6 wide; marker shapes carry a contour 1.6 wide in a darkened tone of their own colour.

## Components

### Note header

Under the title: an italic annotation, then the note's fields as a row of pairs, a handwritten label over its value, wrapping with a 2.5rem gap. Tags are outlined boxes (1px rule, 3px radius) with no fill. A text (post or evergreen) also says how long its writing took, after its reading time: «Написание» / "Writing", in hours and minutes, the sum of the sessions the author logged on it in the vault (`timeEntries`); without logged time the pair is absent.

A book or course card shows its status; once it is done and has a `finished` date, the status pair becomes «Прочитана» / «Пройден» ("Finished") with that day instead.

A translation carries a slip of paper when its frontmatter has `translation: machine` (translated with AI, not edited) or `translation: edited` (translated with AI, edited by the owner). The slip is a paper object: `paper-cream` with `ink-on-paper` in both themes, a hand-cut edge (`3px 5px 4px 6px`) in a 1.5px pencil outline, tilted 1.2° left, held by a strip of translucent `paper-rule` tape. On it, in Caveat 700, the line ending "· see original", a link in `steel-blue` to the text the page names in `original`, when that text is on the site. Above 1200px the slip is stuck in the left margin, level with the top of the page and right against the text, and scrolls away with the article; it is layered above the left sidebar (a sticky box as tall as the contents, which would otherwise take its clicks) and below the docked contents and their veil; on such a page the contents start at least 9.5rem down, so the slip never covers them at rest. At 1200px and below, and in a link preview, it sits in the column under the fields. The home page never carries it: its text is the owner's own, and a `translation` there is reported in the build log. A `## translation machine` / `## translation edited` section of `site.md` words the line instead of the engine. The feed carries the same line, with the original's address, after the entry's description.

### Contents

A note with two or more headings (to the third level) carries its contents as a column of short pencil strokes in the left margin, right against the text and sticky with it, after [Aaron Pham's garden](https://aarnphm.xyz). One stroke per heading, seeded and baked like every stroke, all 18px at rest whatever the heading's level (only the dock draws them unequal, so a level shown by length would read as a dock stuck in place); strokes 12px apart. They are pencil at 55%; the section being read (the last heading past a line a third down the screen, the screen's bottom at the page's end) is pencil at full strength and a little heavier. Under the pointer the strokes swell like a dock, as on Aaron's: each grows rightwards from its left end by 100px times a bell of its distance from the pointer (σ 30px, about two and a half strokes); the nearest is full ink in the link colour, the others fade with distance to 30%. While the dock is open the rest of the page, header and sidebars included, goes under a veil: the ground at 60% and a 3px blur, fading in over 220ms; the strip and the name stay sharp above it, and the veil takes no pointer. The nearest heading's name stands right of the longest stroke, over the veiled text, set like a heading (Literata 600, 1.65rem, the heading colour), on one line where the reading column allows and balanced over two otherwise; it never runs past the column's right edge or the window. Keyboard focus opens the same dock and veil around the focused stroke and wins over the pointer; Escape puts both away and leaves focus on its stroke, until the pointer or focus comes back anew. A click goes to the heading. The strokes stretch with a non-scaling line, so their weight and round ends hold at any length. The pointer stays the plain pencil over the strokes: corners jumping from one stroke to the next would cover the name. At 1200px and below there is no margin and no contents (at exactly 1200 the tablet layout still holds). Lengths ease towards their targets each frame and the veil fades; under reduced motion both snap. Without the script a stroke under the pointer or focus names itself in a smaller face on the ground, since there is no veil.

The strokes say where the reader is, not what the text holds. So at the top of such a note the same contents stand written out in the left margin, right-aligned and level with the first paragraph of the text (with the title when scripts are off), 4.5rem clear of the strokes: a Caveat label ("Contents"), the second-level headings in the body face at 0.92rem and 500, deeper ones smaller and grey. The list is part of the page, not of the margin: it scrolls away with the opening, and the strokes carry on alone. Above 1200px only, like the strokes; never in a preview or in print.

### Site footer

The last line under every page, in the column, written in Caveat at label size and `gray`: the colophon (only once it is published, and not on the colophon itself), the list of drafts on the same terms ("drafts", «черновики»), the owner's GitHub, Bluesky and ORCID, the site's feed ("rss"), the texts' licence, CC BY 4.0, in the page's language, and the site in the other language. No rule above it and no plate behind the links; a link turns the hover colour under the pointer.

### Feed

The Atom feed of each site (`/feed.xml`; the Russian one also stays at `sanch.pet/ru/feed.xml`), opened in a browser, is styled by `/static/feed.css` (no XSLT, no script): the site's ground and text in light or dark by `prefers-color-scheme`, the feed title, a subscribe block, then a compact list, one line per entry: its title as a link on the left, its day in muted text on the right, a light rule between lines; below 480px the day goes under the title. A note has no title, so its line names it by its address (`2026-11-22-1840`) in IBM Plex Mono. The lines are XHTML that the feed carries in each entry (with a viewport for phones); feed readers skip it as foreign markup, and the Atom text itself is hidden. The subscribe block is a Caveat label («подписка», "subscribe") and the note on what the feed is for; the note itself gives the address. A code span in the note (the subscribe command) is copied whole on a click by `/static/feed.js`, and «скопировано» / "copied" appears beside it in Caveat for a moment; without the script a click still selects the span whole. Anything else in the document, such as a style element a browser extension injects, is hidden. The note is the `## feed` section of `site.md` in the texts (`russian/site.md` for the Russian site), written in Markdown with ordinary links: paragraphs, links, bold, italic, inline code and an Obsidian callout (`> [!note] Title`, drawn as a titled block edged in the link colour) survive, everything else keeps only its text; without the section the engine says what the address is for itself. The stream carries "rss" in Caveat above the first year's rule, at its right end.

### The other language

Two sites share this design: sanch.pet in English and ru.sanch.pet, a small one for what is written in Russian, without the library, the radar and the races. Neither shows the other's texts in its lists. The way across is the last link of the footer, the other site's language code ("ru", "en"). A text that exists in both languages links to its pair in the header fields, "Also in: Russian" / «Есть и на: английском»; a text marked as a translation links to its original in the mark instead. A link that leaves for the other site looks like any external link.

### Held line

A page can keep a line to itself until a reader asks for it. In the texts it is a callout, `> [!reveal]`, and the highlighted word (`==word==`) nearest before it is what a reader clicks. The word looks like running text with a dotted pencil line under it; a click makes the page answer in a speech balloon that hangs from the word over the text below it: a pencil outline with uneven corners, the hand of the margin notes (Neucha), and a tail that touches the clicked word. A second click on the word, a click anywhere outside the balloon, or Escape puts it away; what it has said so far is kept. Highlighted words inside the callout hold back what follows them, so a line can come out in pieces. A piece ends at its word, or at the end of the word's line where the callout breaks the line there, so words after the clicked one can arrive with it. Without scripts the words are plain text and the line stays out of the page. The home page's closing links, written by hand, carry no mark of an external link.

### Link

A link in the text is underlined in pen: a 1px underline at 45% of the link colour, full colour under the pointer. No wash behind it.

A footnote mark is the one exception: a superscript number at 600 on a chip of the link colour at 24%, no underline, filled with the link colour under the pointer. A bare digit underlined like a link is lost in running text.

A link to a text not written yet is the other exception: its underline is dashed, at 70% of the link colour and full colour under the pointer, wherever it stands (in a text, in a list under one). What is planned is drawn dashed here, as a planned race's bib is. A link into the private vault is no link at all: the build keeps its words and drops the anchor.

### Cursor

With a mouse the pointer is the owner's pencil (`cursor.tsx`), drawn from a seed like every stroke and following the theme. Over a link in the text the pencil stays and pens a full-colour line under the link in place of the 45% underline. A control outside the text (a button, a list row) is framed by four pencil corners, the pencil shrinking to its point and leaning a little towards the block. A drawn object that is a link (a book, a radar blip, a bib, a shape in a drawing) takes a marker: cream barrel, steel-blue nib. A footnote mark gets a handwritten question mark beside the point; the radar's scope a crosshair. Over running text and fields the pencil stays, its point held over the line as if about to write; the system cursor never comes back while the drawing is on, so it does not flicker between parts of the page.

The drawing replaces the system cursor only after the first mouse move with the layer already mounted, so a failed script leaves the system cursor. It is off for touch and pen, under `prefers-reduced-data` and `forced-colors`; `prefers-reduced-motion` switches forms without the cross-fade and the underline without drawing on.

### View count

Under a post or an evergreen text, below the closing rule: the number of readers in muted 0.8rem text, "128 просмотров" / "128 views". It appears only once the number arrives and is above zero; a blocked or failed request leaves no gap.

### Popover

The footnote tooltip: page ground, 1px rule, 6px radius, 0.85rem text, a soft shadow, at most 24rem wide. A citation opens the same tooltip with its entry of the bibliography, the entry's link included: under the pointer or on focus with a mouse or keyboard, where a click still goes to the list, and on a tap on a touch screen, where it takes the place of the jump.

### Graph

Quartz's graph view, in the right column and under the text on a phone. Its d3 and pixi.js load after the page, once the browser is idle and the graph is within a screen of the viewport (`local-plugins/graph.ts`); the box keeps its size meanwhile, so nothing shifts when it draws. A phone reader who never scrolls to it never fetches them.

### Sources and texts list

A plain list under the text with a 1.2rem heading; an entry's secondary part (kind, date) follows in 0.85rem muted text. No drawing.

An entry that has no card is its text as written; an address in it is a link that shows the address itself. A citation in the text, «[Lamport, 1998]», is a link to its entry in this list: the author and year carry the pen underline of any link, the brackets stay outside it.

### Unwritten text

A text the author has named and not written yet (`draft: true` on a post or an evergreen note) has a page: its title, then a stamp, the page's one loud thing. The stamp is the mark a research archive puts on a file it does not give out: a frame of two hand-drawn rectangles, a heavy one (3px) and a fine one inside it, turned 1.4° off the level; in it a small uppercase line "Research in progress" with the file's name opposite in the code face ("File leader-election"), the large line "Subject under study" in the heading face, bold, uppercase, letter-spaced, and a small uppercase line "Access restricted. Findings are withheld until the text is written." In Russian: «Исследование ведётся», «Дело …», «Предмет изучается», «Доступ ограничен. Результаты не выдаются, пока текст не написан.» The frame and the large line are marker orange in both themes; the small lines are pencil (`darkgray`), since marker orange is too light for small text. Every word is text, and only the frame is drawn. The stamp is as wide as its words and never wider than the column; it does not move.

A draft set aside (`dropped: <day>`) keeps its page with the same stamp in pencil alone and a dashed frame: "Research suspended", "Subject set aside", "Set aside on 20 December 2026. The file is retained." The marker is gone because nothing is promised any more.

Under the stamp, as plain lists of the Sources kind: the source cards the text is planned from, the pages that link to it (an evergreen note or a post says which it is), and a small link to the list of all drafts. Nothing else: no fields, no contents, no right column, no drawing. The body of the file is never read into the build, so the page, the search index, the sitemap and the feed have none of it; the page asks not to be indexed.

The list of drafts is a note with `type: drafts` (`/drafts`), reached from the site footer. Under its text, one entry per draft without bullets: the title as a dashed link, its rank after it in 0.85rem muted text, then its tags as small outlined boxes (the tag box of a note's fields; they are not links, since a draft is on no tag page), and under them what the rank is made of, "planned from" the cards and "linked from" the pages, each a pen-underlined link. The rank is 3 when a source card stands behind the draft, plus 2 for each evergreen note that links to it and 1 for any other page; a card's own list of what is planned from it is not a link on top of its 3. The highest comes first. Drafts set aside follow under a "Set aside" / «Отложено» heading with their day and no rank.

Above the list, when there is something to choose, a row of choices in the same outlined boxes under field labels: "Order" (by rank, by title) and "Tag" (all, then every tag the drafts carry). The chosen box is outlined in ink. A tag leaves only the drafts that carry it, and a group left empty goes with them; "by title" reorders the list. The choices are radio buttons and the page's style sheet does the rest, so they work without scripts; a choice is not kept in the address.

A source card continues its texts with the drafts planned from it: under the list of texts, a field label "Planned" / «Задумано» and the drafts as dashed links, in the place the card gives its texts or, on a card without one, in the section under the page.

### The item a reader came to

The entry of Sources or the note of Notes a reader comes to from its mark in the text is underlined in marker orange, line by line, by one seeded stroke stretched to each line. One item of the page at most is marked, across both lists: the mark stays while the page's address names the item, moves with the next mark followed, and goes when the address names none. It is a class the script keeps; without scripts nothing is marked.

While the reader has a place in the text to return to, the marked item carries the way back: a pencil arrow pointing left, drawn from a seed, 1.4rem, at 70% and in the link colour at full strength under the pointer or focus. It is a button named "Back to the text" / «Назад к тексту» and does what the browser's Back does, so the reader lands where they were reading. It stands in the margin left of the item's number, out of the flow, so the list does not move; at 1200px and below there is no margin and it takes the number's place while the item is marked. A mark followed from the keyboard moves focus to the arrow, and the arrow gives focus back to that mark. A page opened at an item's address has no text position behind it and shows no arrow. The ↩ at the end of a note stays: it works without scripts and on a page opened at the note.

### Series

Texts that share a `series` name in frontmatter end with the whole series, first after the closing rule: a handwritten label, «Серия «…»» / "Series “…”", then a numbered list in the order the texts came out. The current text sits in its place unlinked, at 600, with a pencil underline; the others are links underlined in pen as in the text. Below, the way on: "раньше" / "earlier" and "дальше" / "next" in Caveat 1.15rem muted, each before its link; side by side on a wide screen, stacked under 800px. A series of one draws nothing.

### Stream

A dated list of what happened in the garden, and the same list narrowed to one kind of page (the posts page). Years are labelled by hand, each label followed by a pencil rule. A row is a day written by hand in the margin column (4.6rem), then what happened in 0.85rem muted text, then the page's name as a link; a day is written once for the rows that share it. A text's name is set at 600, a catalogue card's at 400, and cards entered on one day share one row. A note has no name: its day is its link and its text stands in the row at body size. A finished book and a race that was run carry the marker's tick, the only red in the list. Below 560px the day stands above its row. The header's handwritten word leads here from every page.

### Drawing

A hand drawing from the texts repository, inlined as SVG so that its labels are page text and its shapes can be links. A linked shape thickens its stroke to 4 on hover and focus, and its label underlines.

A sketch drawn by hand on a tablet (`.garden-sketch`) comes in the same way, with no paper card of its own: it sits on the page's ground at the size it was drawn, so the handwriting matches the text. Its black pen is pencil and follows the theme; any other pen is a marker from the palette (orange is `cover-ochre`) and keeps its colour.

### Post cover

A post or an evergreen note may carry a cover image: the one its `cover` property names or, without it, the picture that opens the text. An opening picture with a caption or `|right` stays in the text. The build prints it in black and white with grain, like every raster picture of a text (Layout); `cover-color: true` keeps it in colour.

### Bookcase

The library as one case in pencil with books in marker. Read books stand on the shelves, a shelf run per group. Books not yet begun lie in stacks on nightstands beside the case, still in their paper band; the ones being read lie on top. A book can be pulled out to show its card. The page opens on the whole scene, case and nightstands, and above 1200px the stage ends at the window's foot, so nothing of it waits below the fold, and the frame above it is kept short (1.5rem over the header in place of 6rem, the view tabs at the right of the title's line); on a phone it opens on the top of the case instead, where the whole would be too small to read. A book whose card is not yet translated stands on the other language's shelf among its translated neighbours, under their name for the section.

Wherever books stand together they are ordered alike: the one with the most texts written on it first, then the one finished last, then by author.

A book may wear the spine of its real edition instead of the marker one, standing, lying on a nightstand and turned in its card: a drawing named after the cover, `<cover>-spine.svg` beside it, upright, lettering as outlines. It is stretched to the book's spine on the shelf, so it is drawn to the edition's own proportions.

Left of the case, in the empty margin above 1200px, the same books stand as a list a reader can search. Its sections are what is being read, the shelves and what waits, each under a Caveat label (1.5rem, `gray`) with the number of its books at the right in small body figures; a label folds its section away and a search opens it again. A row is the title, the day the book was finished at the right, and under it the author and the year parted by a middle dot. A book being read carries a marker-orange dot after its title, a thing under way; a book with texts written on it carries their number in a small outlined box. Pointing at a row pulls its book out and opens its card, and both stay when the pointer leaves, so the card can be reached; a click on the row of a book not yet out does the same at once and stays on the page, and a click on the row of the book that is out goes to its page.

### Radar

A pencil instrument with a round scope, rings from the hub outwards, and a cream knob outlined in burgundy. Blips are numbered in Caveat on cream. The scope is the picture; the list under it is the content and works without a script.

A blip's age is counted from its `since`, the day it took its ring: for its first 90 days it is new and is circled in pencil; after 365 days it fades to 45%, a place not looked at again for a year. Its number in the list carries the same mark (a pencil outline, or the same fade) and the word for it. The site builds daily so the marks move without a push. A blip that came from another ring keeps its pencil trace pointing where it came from. Dots in one cell push each other apart; a cell holds about 11 in the inner ring and 16 in the others before they touch, and a build that crosses that warns. A click on a blip goes through the SPA router; with a modifier key it keeps the browser's meaning.

Pointing at a blip, focusing it or pointing at its row in the list lights that tool, as the Thoughtworks radar does: the other blips step back to 28%, the other sectors are veiled at half and their names and the other rings on the scale drop to 40%, and the blip itself grows and keeps full marker red. Over it hangs a paper slip, cream in both themes in a pencil outline, with the name in Caveat and the ring under it; the slip sits above the dot and goes under it or slides sideways when the window has no room. The blip's row in the list shows the same tool: its number grows and the name takes its full underline. A finger has no hover, so the first tap on a blip shows the slip and a second one opens it. The slip stands in for the native tooltip; the blip's link keeps the same words as its accessible name.

### Bib

A race the author picked, as a paper bib: cream ground, 2px outline, four pin dots in the corners, the distance as a large Caveat number. A planned race has a dashed outline; a registered one turns the number marker red; a finished one gets a burgundy uppercase stamp.

## Do's and Don'ts

### Do:

- **Do** start a new module by naming the object from the study it is, then draw that object.
- **Do** draw structure in pencil (the theme's text colour) and what carries meaning in marker with a darker contour.
- **Do** generate strokes from a seed and bake them into paths, as `bookcase.tsx` and `brand/src/gen_icon.py` do.
- **Do** keep content reachable without the drawing: a list under the radar, the picks under the calendar.
- **Do** give every moving drawn part a `prefers-reduced-motion` override, as the four drawn modules do.
- **Don't** hand the pointer back to the system cursor over text or fields; switching between the two reads as a glitch.

### Don't:

- **Don't** set running text in Caveat.
- **Don't** put a box-shadow on a card or a panel; shadows belong to popovers and to a book pulled from the case.
- **Don't** use marker red as a general accent.
- **Don't** recolour a paper or marker object for the dark theme; only pencil follows the theme.
- **Don't** draw a straight rule in the frame where a pencil stroke belongs, or set a block's label in the text face.
