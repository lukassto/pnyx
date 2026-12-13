# Save presenter layouts as files

The Layout window of the speaker page (the Layout button or `Shift+L`) saves arrangements of the panels as layouts. Under `pnyx dev` each saved layout is a `.pnyx` file on disk, so every browser finds it, another deck can use it, and a project layout can be committed with the deck.

## Start the dev server

```sh
npx @pnyx/cli dev --open
```

Open the speaker page from the link that `dev` prints. The link carries the token that lets the page write files. A deck opened from a file or served by `pnyx serve` keeps its layouts in the browser instead, see [layouts without the dev server](#layouts-without-the-dev-server).

## Choose where a layout lives

Save as asks for a name and a scope, and shows the file it becomes:

| Scope | Folder | Who sees it |
| --- | --- | --- |
| Mine | `~/.config/pnyx/presenter-layouts/`, or `$XDG_CONFIG_HOME/pnyx/presenter-layouts/` when that variable is set, `%APPDATA%\pnyx\presenter-layouts\` on Windows | Every deck on this machine |
| This project | `presenter-layouts/` next to `deck.md` | This deck only |

The file name comes from the layout name: `Big room` becomes `big-room.pnyx`, and `big-room-2.pnyx` when that name is taken. Rename renames the file, Move to the other scope moves it, and Delete removes it. Undo in the message of a save, rename or delete brings back the file as it was. The file keeps an `id`, so pins (`Alt+1` to `Alt+9`) and the recent list still find a renamed layout.

The Layout window lists your own layouts and those of this project. Layouts of other projects are not listed: the dev server reads only the two folders above. To use one in another deck, save it as Mine, or copy the file into that deck's `presenter-layouts/` folder.

Saving a layout in the project folder does not rebuild the deck or reload the speaker page.

## Edit or share a file

A layout file is JSON with the header of every [`.pnyx` file](../reference/pnyx-files.md):

```json
{
  "pnyx": "presenter-layout",
  "v": 1,
  "name": "Big room",
  "id": "l3f9a2c",
  "tree": {
    "v": 1,
    "root": {
      "dir": "row",
      "parts": [
        { "ratio": 62, "node": { "area": ["current", "tools"], "tabs": true } },
        { "ratio": 38, "node": { "area": ["notes", "next"], "tabs": true } }
      ]
    }
  },
  "dock": "bottom"
}
```

Edit it by hand or copy it to another machine. The dev server checks every file against the schema of the kind when it reads it, and the Layout window leaves out a file that does not pass. `npx @pnyx/cli schema presenter-layout` prints the JSON Schema for your editor.

## Layouts without the dev server

Without `pnyx dev` the Layout window keeps layouts in the storage of the browser. Reveal in folder in the details of a layout downloads it as a `presenter-layout` file.

When you open the speaker page under `pnyx dev` later, the layouts of that storage that are yours or belong to this deck are offered as files: a message and a note at the top of the Layout window say how many there are, and Save as files writes them. Each layout leaves the browser storage only after its file was written, so a failed write loses nothing. Layouts of other projects stay in the browser.

The default layout and the time each layout was last used stay in the browser, also with files.
