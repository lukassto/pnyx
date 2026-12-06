# 0028: Own allowlist sanitizer for author HTML

Status: Accepted

## Context

The trust level `extended` lets an author write raw HTML (`html` slides) and layout templates. That HTML must never run script, load a network resource or touch the page around the slide. `core` has no DOM and no runtime dependencies, so DOMPurify (needs a DOM) and sanitize-html (parser and many transitive packages) do not fit. Marp uses an allowlist of tags and attributes with value sanitizers on top of the `xss` package. DOMPurify and sanitize-html both work as allowlists, which is the model that survives new browser features, unlike a denylist.

## Decision

- A pure module in `packages/core/src/sanitize` with a tokenizer and a tag stack. It only writes tags it builds itself, from the tag allowlist and the per-tag attribute allowlist, and it re-escapes every value.
- Removed with their content: script, style, iframe, frames, object, embed, form controls, template, noscript, head-like tags, media tags, `header` and `footer`, and SVG `foreignObject`, `use`, `image` and animation tags. Unknown tags lose only the tag. Comments, doctypes and processing instructions are dropped.
- Attribute values have their own sanitizers: links are https, mailto, relative or `#fragment`; images are deck-folder paths or base64 raster data URIs; `style` keeps only declarations from a property allowlist whose values use plain characters and allowed functions (no `url()`); classes and ids cannot use the reserved prefixes `pnx-` and `s-`, except the public hooks listed in `DEFAULTS.extend.publicClasses`; SVG paints are colours or `url(#local)`.
- Limits on input size and nesting. Everything removed is reported as `E_TRUST_HTML_*` warnings.
- Property tests with fast-check: for arbitrary input the output has no script, no event handler and no script URL, and sanitizing twice changes nothing.

## Consequences

- Strict decks never reach the sanitizer because they cannot contain HTML. Extended decks are safe even when the HTML comes from an agent.
- A new tag or attribute is a one-line allowlist change plus a test.
- The sanitizer is not an HTML parser: malformed markup is repaired by closing tags, not by browser rules.
