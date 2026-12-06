# 0022: Syntax highlighting through a port

Status: Accepted

## Context

Code slides should be highlighted without any script in the page. Render must stay pure and synchronous. Shiki is the best highlighter, but it loads grammars asynchronously and is large.

## Decision

`renderDeck` takes an optional `highlight` function, a port with the signature `(code, language) => tokens[][] | undefined`. Without it, code renders as plain text. The entry `@pnyx/render/shiki` builds the default port: `createShikiHighlight()` loads Shiki 4 with its JavaScript regex engine (no WebAssembly) and a theme whose colours are markers. Each marker stands for a token kind (keyword, string, comment, number, function, type, punctuation). The adapter returns kinds, not colours, and the page CSS maps kinds to the colours of the active deck theme (`tk-keyword` and so on). One highlighted deck therefore works in all six themes and in both colour schemes.

`shiki` is the only runtime dependency of `@pnyx/render` besides core and the runtime package. It is reached only through the `./shiki` export, so a caller that passes its own port never loads it.

## Consequences

- The JavaScript engine is not byte-identical to the WebAssembly engine for every grammar. For slides with at most 14 short lines the difference is rare, and the output is still safe, because token text is escaped.
- Fifteen languages are loaded by default. A caller can pass another list.
- Highlighting is a build-time cost paid once per process.
