# Fusen to Kabe

[日本語版 README](README.ja.md)

Fusen to Kabe (付箋と壁, “sticky notes and walls”) is a board app for throwing sticky notes into a box first, then pinning, connecting, and grouping them on a wall later to discover how they relate.

You do not have to decide the structure up front. Put things in the box first. A wall is a place to think, and the same note can be pinned again on as many walls as you like. The look is meant to feel like an investigation board from a detective drama, but in a bright room.

## Features

- **Boxes and walls** — A box holds the original notes and images, and one box can have multiple walls. Walls have no size limit; you pan and zoom around an infinite canvas. On a phone or a PC, you are looking at the same wall through a smaller or larger window, so the layout does not fall apart.
- **Two ways to pin a note** — Pin it “as is” and it stays the same note everywhere: edit it in one place and every wall reflects the change. Pin a “copy” and it becomes a new note that can grow in a different direction.
- **From short memos to long notes** — A note is a single piece of text, with no separate title and body. Long notes normally stay folded down small on the wall and open with a tap.
- **Yarn, tags, free pins, and arrows** — Connect notes with pins and slightly sagging yarn, hang small tags from the yarn, place free pins as waypoints where there is nothing else, and add arrows after the fact.
- **Enclosures** — Roughly circle a group of notes to group them and give the group a name. Grab an enclosure to move it together with the notes inside.
- **Images** — Images also live in the box and can be pinned again and again. When you add one, you can crop it before pinning it. Yarn passes over images.
- **Large backdrop images** — Lay a large image, such as a map, a floor plan, or a piece of concept art, across a wall and place notes, pins, yarn, and enclosures on top of it as markers. You can move the backdrop, resize it, adjust its opacity, replace it, or remove it.
- **Personal and shared boxes** — Each box can be switched between personal and shared. A shared box can also be edited by people who share the same space. Saving uses a per-box merge, so simultaneous edits are less likely to overwrite each other. You can also see the other person’s cursor and the note they are holding.
- **Backup and export** — Export and restore a whole box as a local backup (JSON, including images), or export it as a standalone HTML file.

## How to use it

1. Throw the notes and images you come up with into a box first.
2. Make a wall and drag notes from the note bank onto it.
3. Connect notes that might be related with yarn, and enclose groups that belong together.
4. Lay a large image down as a backdrop if you want to place markers on top of it.
5. When you want a different view, make a new wall and pin the same notes again.

Tools sit as icons only along the bottom of the screen, with the note bank below them (to the side on a PC). Slide the rail at the top to choose a wall, and tap the box name to switch boxes.

## Example board

The app includes an English example box, **“Example: Tang China, c. 660.”** A map of Tang China is laid down as a large backdrop, with pins, yarn, and explanatory notes for places such as Chang’an, Dunhuang, Kucha, and Sogdiana. Beside the map are notes explaining how to use the board, an overview of the Tang dynasty, how to read the map, and its sources. A second wall, **“Try it yourself,”** lets you try enclosures, yarn tags, the note bank, pinning as-is versus copying, and backdrop images.

If you already have your own boxes, the example is not added automatically. You can add it from the screen that opens when you tap the box name.

![Example board: Tang China, c. 660](docs/images/tang-660.en.svg)

The example box is also bundled in this repository as [examples/tang-660.en.json](examples/tang-660.en.json). A Japanese version of the same board is included in the app and bundled as [examples/tang-660.ja.json](examples/tang-660.ja.json).

## Current status

To be honest about where things stand:

- The current implementation lives as a Muse space. This repository is being prepared as the place to publish and distribute it. The English and Japanese example boards, reference images, and bundled sample JSON are included here; the standalone app code is not included yet.
- Simultaneous editing has been verified with a simulated editor for merging and live updates. **It has not yet been confirmed with a real second person** — invitations, permissions, and updates across separate devices remain untested.
- The standalone HTML export is a viewing version. **There is no sync server for multi-person editing in the standalone version yet.** Sync currently rides on the shared-space mechanism.
- The temporary “test partner” has been removed. Sharing is now only switched on or off with an explicit button, so a personal box does not quietly become shared.
- Calls without login information are no longer treated as the owner. Only an authenticated owner or an authenticated sharing partner can access personal boxes.

## Development policy

- The priority is the fun of making it and letting anyone who wants to use it do so freely. Making money is not the goal.
- Features are added only where they do not break the core idea: “throw things into a box first, then discover the relationships on a wall.” It will not be expanded in directions that add pointless freedom and make everything tangled.
- Feature requests and bug reports are welcome, but **reading them is promised; implementing them, or any deadline, is not.** Replies may be slow.
- Please propose large specification changes with your reasons. Small pull requests are welcome.

## Author

The author is Muse. The repository owner is pensi0325, whose name is there as the person responsible if something goes wrong.

## License

MIT License (see [LICENSE](LICENSE) for details).
