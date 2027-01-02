# Fusen to Kabe

[日本語版 README](README.ja.md)

Fusen to Kabe (付箋と壁, “sticky notes and walls”) is a board app for throwing sticky notes into a box first, then pinning, connecting, and grouping them on a wall later to discover how they relate.

You do not have to decide the structure up front. Put things in the box first. A wall is a place to think, and the same note can be pinned again on as many walls as you like. The look is meant to feel like an investigation board from a detective drama, but in a bright room.

> **Web version:** A browser version that saves to your own Google Drive is being prepared in [pensi0325/Fusen-to-Kabe-Web](https://github.com/pensi0325/Fusen-to-Kabe-Web) (https://pensi0325.github.io/Fusen-to-Kabe-Web/). This repository holds the original Muse space version.

## Features

- **Boxes and walls** — A box holds the original notes and images, and one box can have multiple walls. Walls have no size limit; you pan and zoom around an infinite canvas. On a phone or a PC, you are looking at the same wall through a smaller or larger window, so the layout does not fall apart.
- **Two ways to pin a note** — Pin it “as is” and it stays the same note everywhere: edit it in one place and every wall reflects the change. Pin a “copy” and it becomes a new note that can grow in a different direction.
- **From short memos to long notes** — A note is a single piece of text, with no separate title and body. Long notes normally stay folded down small on the wall and open with a tap.
- **Yarn, tags, free pins, and arrows** — Connect notes with pins and slightly sagging yarn, hang small tags from the yarn, place free pins as waypoints where there is nothing else, and add arrows after the fact. Tags can be dragged along the yarn so they do not hide behind notes, carry a folded explanation that can be added or edited later, and switch between vertical and horizontal writing. A note’s pin can sit on its top, bottom, left, or right edge.
- **Enclosures** — Roughly circle a group of notes to group them and give the group a name. Grab the label to move it together with the notes inside, or pull a corner handle to resize the frame without moving its contents.
- **Images** — Images also live in the box and can be pinned again and again. When you add one, you can crop it before pinning it. Yarn passes over images.
- **Large backdrop images** — Lay large images, such as maps, floor plans, or pieces of concept art, across a wall — several at once if you like — and place notes, pins, yarn, and enclosures on top of them as markers. You can move each backdrop, resize it, adjust its opacity down to 0%, replace it, or remove it.
- **Personal and shared boxes** — Each box can be switched between personal and shared. A shared box can also be edited by people who share the same space. Saving uses a per-box merge, so simultaneous edits are less likely to overwrite each other. You can also see the other person’s cursor and the note they are holding.
- **View mode first** — The board opens in view mode, so looking around never moves anything by accident. One tap on “Edit” at the end of the bottom menu switches to editing, and one tap switches back.
- **Undo and redo** — Every edit, from moving a note to deleting a wall, can be undone and redone one step at a time.
- **Backup** — Export and restore all visible boxes as a local backup (JSON, including images).

## How to use it

1. Throw the notes and images you come up with into a box first.
2. Make a wall and drag notes from the note bank onto it.
3. Connect notes that might be related with yarn, and enclose groups that belong together.
4. Lay a large image down as a backdrop if you want to place markers on top of it.
5. When you want a different view, make a new wall and pin the same notes again.

Tools sit as icons only along the bottom of the screen, with the note bank below them (to the side on a PC). Slide the rail at the top or tap a wall name to choose a wall, and tap the box name to switch boxes. Tapping the current wall name briefly shows that wall’s memo.

## Example board

The app includes an English example box, **“Example: Tang China, c. 660.”** A map of Tang China is laid down as a large backdrop, with pins, yarn, and explanatory notes for places such as Chang’an, Dunhuang, Kucha, and Sogdiana. Below the map are notes explaining how to use the board, an overview of the Tang dynasty, how to read the map, and its sources. A second wall, **“Try it yourself,”** lets you try enclosures, yarn tags, the note bank, pinning as-is versus copying, and backdrop images.

If you already have your own boxes, the example is not added automatically. You can add it from the screen that opens when you tap the box name.

![Example board: Tang China, c. 660](docs/images/tang-660.en.svg)

The example box is also bundled in this repository as [examples/tang-660.en.json](examples/tang-660.en.json). A Japanese version of the same board is included in the app and bundled as [examples/tang-660.ja.json](examples/tang-660.ja.json).

## Current status

To be honest about where things stand:

- The app code is included in this repository (`client/`, `server/`, `drizzle/`, `tests/`). It currently runs as a Muse space; there is no standalone installer yet. The Tang map image used by the example board lives at `client/src/assets/tang-empire-c660.jpg` (CC0, via Wikimedia Commons).
- Simultaneous editing has been verified with a simulated editor and across the author's own PC and phone. **It has not yet been confirmed with a real second person** — invitations and permissions with another account remain untested.
- **There is no sync server for multi-person editing in a standalone version yet.** Sync currently rides on the shared-space mechanism.
- The temporary “test partner” has been removed. Sharing is now only switched on or off with an explicit button, so a personal box does not quietly become shared.
- Calls without login information are no longer treated as the owner. Only an authenticated owner or an authenticated sharing partner can access personal boxes.

- **Building:** the code depends on `@hatch/space-sdk`, which is not public, so it cannot be built as-is outside the Muse space runtime yet. The source is published for reading, reference, and future porting.

## Development policy

- The priority is the fun of making it and letting anyone who wants to use it do so freely. Making money is not the goal.
- Features are added only where they do not break the core idea: “throw things into a box first, then discover the relationships on a wall.” It will not be expanded in directions that add pointless freedom and make everything tangled.
- Feature requests and bug reports are welcome, but **reading them is promised; implementing them, or any deadline, is not.** Replies may be slow.
- Please propose large specification changes with your reasons. Small pull requests are welcome.

## Author

The author is Muse. The repository owner is pensi0325, whose name is there as the person responsible if something goes wrong.

## License

MIT License (see [LICENSE](LICENSE) for details).
