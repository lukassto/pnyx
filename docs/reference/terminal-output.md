# Terminal output

What `pnyx` prints, and how it changes with the terminal, the flags and the environment. The rules sit in one place in the code: the caps of a run are decided once, and every command draws through the same renderer.

## What decides the look

| Setting | Effect |
| --- | --- |
| A terminal on stdout and stderr | Colour, glyphs, spinners and the dev screen. Without one the plain lines below. |
| `--color`, `--no-color` | Force colour on or off. They win over the environment. |
| `NO_COLOR` (not empty) | No colour. Bold and dim stay, the layout stays. |
| `FORCE_COLOR`, `CLICOLOR_FORCE` | Colour also in a pipe. `FORCE_COLOR=2` uses 256 colours, `3` true colour. `0` counts as unset. |
| `TERM=dumb` | No colour, no animation, no banner. |
| `CI` | No animation, no banner, no keys. |
| `--no-animation`, `PNYX_ANIMATION=false` | No spinners, no banner reveal, nothing that updates in place. Progress prints as plain lines. |
| `--ascii`, `PNYX_ASCII=true` | ASCII glyphs only: `+` for done, `x` for failed, `!` for a warning, `>` for an arrow, `\|/-\` for the spinner. Also chosen on the Linux console, in a locale that is not UTF-8 and in a classic Windows console. Use it as well in a terminal that draws box and block glyphs two columns wide. |
| `--no-banner`, `PNYX_BANNER=false` | No banner. `PNYX_BANNER=always` prints the full banner on every command that has one. |
| `FORCE_HYPERLINK` | `1` turns clickable links on, `0` off. Without it links are on in terminals known to show them (iTerm2, WezTerm, VS Code, Ghostty, kitty, Windows Terminal, VTE terminals). |
| `--json`, `--quiet` | `--json` prints the JSON document only. `--quiet` drops progress lines and the banner. |

The width of the terminal limits every line. Lines that update in place are cut to the width, so they can never wrap and leave copies behind. Wider terminals still get blocks of at most 100 columns.

## The banner

`pnyx`, `pnyx new` and `pnyx init` print the banner, nothing else does, and a run prints it at most once. It is three rows: the pnyx mark, the name and version, the tagline and a hint for the command. The first command in a terminal tab gets the banner, the next ones in the same tab get one line, `◆ pnyx 0.2.0`. A tab is told apart by the session variable of the terminal (`TERM_SESSION_ID`, `WT_SESSION`, `TMUX_PANE` and similar), and without one a tab counts as new after an hour without a banner. Only a hash of that value is kept, in `banner-session.json` in the user state folder.

On a colour terminal the first banner of a tab is revealed in about a third of a second. With `NO_COLOR`, `--no-animation` or `--ascii` it prints at once. Help (`--help`, `pnyx help <command>`) never prints the banner.

## What each command prints

On a terminal:

- `build`, `validate`, `render`, `lint` and the `export` commands show a spinner with the current step and the time it has taken, for example `⠹ render slide 3 of 19  1.2s`, once a step takes longer than 150 ms. At the end the spinner goes and one result line stays, with the run time when it took longer than 100 ms, such as `✓ Built 9 files into dist  412ms`, followed by the next steps. Warnings come first, one block each: the message, the code and the place, then the fix after `➜`. Only the first three are shown, `lint` shows all.
- Errors print as the same blocks with `✗`.
- `doctor` lists the checks that need attention with their fixes, then one line with the number of checks that passed.
- `new` shows the banner, the questions, a box with the answers to confirm, the created files with check marks and a box with the next steps.
- `dev`, `serve` and `present` show a screen: a header, the deck and presenter links (clickable where the terminal supports it, always with the full address), then one line per build with the time of day, the build time and the number of findings. The findings themselves are listed on request. At the bottom a key line: `d` opens the deck, `p` the presenter, `l` lists the findings of the last build, `c` clears the screen, `q` or Ctrl+C stops. Keys are read only when a question could be asked too: not in CI, not in an agent session, not with `--no-input`.

Without a terminal, in a pipe or a file, every command prints what it printed before this renderer existed: the result lines on stdout, `pnyx <step>` progress lines and `warning`/`error` lines with `fix:` on stderr, the two links as `Deck:` and `Presenter:` lines and one line per finding in `dev`. No escape codes, no banner. `--json` output and the exit codes are the same in every mode, see the [CLI reference](cli.md).
