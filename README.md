# sanch.pet

The engine behind [sanch.pet](https://sanch.pet), an English site with posts, evergreen notes, a library, a tech radar and a race calendar, and behind [ru.sanch.pet](https://ru.sanch.pet), a small site of what is written in Russian. The texts live in [sanchpet/texts](https://github.com/sanchpet/texts); this repo turns them into the sites.

## Layout

Built on [Quartz](https://github.com/jackyzha0/quartz) v5. The garden's own code:

- `quartz.config.yaml`, `quartz.ts`: which plugins run, in what order;
- `local-plugins/`: the garden's components and emitters (languages, note header, bookcase, radar, races, feeds, analytics);
- `scripts/`: self-hosting of third-party assets and the Telegram announcer;
- `DESIGN.md`, `PRODUCT.md`: the look and who it's for.

`quartz/` is the Quartz engine. A few core files carry the garden's own changes; the rest is as upstream left it.

## Running locally

```sh
mise install
npm ci
git clone https://github.com/sanchpet/texts ../texts
npx quartz build -d ../texts --serve
```

The texts are grouped by folders the site does not have: `sources/` for the cards of books and courses, `writings/` for posts, notes and evergreen notes, `russian/` for the Russian site. `npx tsx scripts/filing/cli.ts ../texts` files what they hold into the site's sections in the clone; without it those pages are missing. It leaves the clone with the texts of one site, the English one, and a list of the other's pages for links to them (`neighbour.json`). With `SITE=ru` set for both commands they file and build the Russian site; it needs a clone of its own.

The pictures come out in colour that way. To see them as the site prints them, build from a clean clone of the texts after `npx tsx scripts/prints/cli.ts ../texts`; it rewrites that clone (pictures and links), and `git -C ../texts checkout . && git -C ../texts clean -fd` restores it.

Without the race feed at `races-feed/events.json` (branch `public` of [sanchpet/races](https://github.com/sanchpet/races)) the race calendar builds empty. Checks: `npm test`, `npm run check`.

## Publishing

A push to `main`, or a `repository_dispatch` from texts, runs the Publish workflow: it builds both sites, replaces CDN assets with self-hosted copies and force-pushes each result as one commit, the English site to the `public` branch and the Russian one to `public-ru`. The server pulls those branches every minute.

## Upstream

Quartz changes come in as patches, not merges. `UPSTREAM` holds the last commit of `jackyzha0/quartz` (branch `v5`) that was reviewed. To see what is new since then:

```sh
git remote add upstream https://github.com/jackyzha0/quartz.git
git fetch upstream v5
git log --oneline "$(cat UPSTREAM)..upstream/v5"
```

Every Monday the Upstream watch workflow does this and keeps one issue labelled `upstream` with the list; it closes once `UPSTREAM` catches up.

Take what the garden needs with `git diff <from> <to> -- <paths> | git apply -3`, then move `UPSTREAM` to the commit you reviewed up to.

## Credits

Everything a reader meets on the site that comes from someone else is credited in the colophon, with a link to the original ([colophon](https://sanch.pet/colophon)).

Quartz is by Jacky Zhao and contributors, MIT licensed (`LICENSE.txt`).
