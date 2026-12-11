# Error codes

Every issue has a stable `code`, a `message`, a `path` to the field, a `slide` number (1-based) when it belongs to a slide, a `line` when it comes from a file, and a `fix` hint. Placeholders in braces are filled in at run time. Codes do not change between releases; message texts may.

This page is generated from the message catalog. Do not edit it by hand. It lists the codes of the core: the CLI codes are in the [CLI reference](cli.md#error-codes-of-the-cli) and the MCP codes in the [MCP tools](mcp-tools.md#mcp-server-errors).

## Parse errors

The file structure is wrong, before any field is checked.

| Code | Message | Fix |
| --- | --- | --- |
| `E_PARSE_SOURCE_TOO_LARGE` | The deck source is {size} bytes, the limit is {max}. | Split the deck or remove large inline content. |
| `E_PARSE_FRONTMATTER_MISSING` | The deck must start with a frontmatter block between two --- lines. | Add "---", "title: Your title", "---" at the top of the file. |
| `E_PARSE_FRONTMATTER_UNCLOSED` | The frontmatter block that starts on line {line} has no closing --- line. | Add a --- line after the last frontmatter field. |
| `E_PARSE_YAML_SYNTAX` | YAML error: {detail} | Check indentation and quote values that contain a colon. |
| `E_PARSE_BLOCK_MISSING` | Slide {slide} has no block that starts with "::: <type>". | Start the slide with a line such as "::: title" and close it with ":::". |
| `E_PARSE_BLOCK_UNCLOSED` | The "::: {type}" block has no closing ::: line. | Add a line with only ::: after the last field. |
| `E_PARSE_BLOCK_NOT_MAPPING` | The body of a "::: {type}" block must be a YAML mapping of field names to values. | Write fields as "name: value" lines. |
| `E_PARSE_TEXT_OUTSIDE_BLOCK` | Text outside the slide block must be a "Notes:" section, found "{text}". | Move the text under a line that says "Notes:" or into the block. |
| `E_PARSE_NOTES_DUPLICATE` | Notes are given twice, in the block and in a "Notes:" section. | Keep only the "Notes:" section. |

## Schema errors

A value breaks the format or a limit.

| Code | Message | Fix |
| --- | --- | --- |
| `E_SCHEMA_NO_SLIDES` | The deck has no slides. | Add at least one "::: title" block. |
| `E_SCHEMA_TOO_MANY_SLIDES` | The deck has {count} slides, the limit is {max}. | Remove or merge slides. |
| `E_SCHEMA_REQUIRED` | The field "{field}" is required. | Add "{field}". |
| `E_SCHEMA_TYPE_MISMATCH` | The field "{field}" must be {expected}. | Change the value to {expected}.{shape} |
| `E_SCHEMA_TEXT_TOO_LONG` | The text in "{field}" has {length} characters, the limit is {max}. | Shorten it to {max} characters or move detail into the notes. |
| `E_SCHEMA_TEXT_TOO_SHORT` | The text in "{field}" is shorter than {min} characters. | Write at least {min} characters. |
| `E_SCHEMA_TOO_MANY_ITEMS` | "{field}" has {count} entries, the limit is {max}. | Keep at most {max} entries or split the slide. |
| `E_SCHEMA_TOO_FEW_ITEMS` | "{field}" has {count} entries, at least {min} are required. | Add entries until there are {min}. |
| `E_SCHEMA_OUT_OF_RANGE` | The number in "{field}" must be {range}. | Use a value that is {range}. |
| `E_SCHEMA_UNKNOWN_FIELD` | Unknown field "{key}" in "{field}". | {suggestion} |
| `E_SCHEMA_INVALID_VALUE` | The value of "{field}" must be one of {allowed}. | Use one of {allowed}. |
| `E_SCHEMA_UNKNOWN_SLIDE_TYPE` | Unknown slide type "{type}". | {near}Use one of {allowed}. |
| `E_SCHEMA_INVALID_FORMAT` | The value of "{field}" has the wrong format. | Check the format in the reference. |
| `E_SCHEMA_INVALID_SLUG` | The id in "{field}" must use lowercase letters, digits and hyphens. | Use a slug such as "my-slide". |
| `E_SCHEMA_FORBIDDEN_CHARS` | The text in "{field}" contains control, invisible or bidirectional characters. | Remove the hidden characters and retype the text. |
| `E_SCHEMA_MULTILINE_NOT_ALLOWED` | The text in "{field}" must be one line. | Remove the line breaks. |
| `E_SCHEMA_HTML_NOT_ALLOWED` | The text in "{field}" contains HTML, which is not allowed. | Use **bold**, *italic*, `code` or [text](https://example.org) instead. |
| `E_SCHEMA_UNSAFE_URL` | The URL in "{field}" is not allowed. Only https, mailto and relative links are. | Use an https:// address. |
| `E_SCHEMA_UNSAFE_LINK` | The link target "{href}" in "{field}" is not allowed. | Use an https:// address, a mailto: address or a relative path. |
| `E_SCHEMA_UNSAFE_PATH` | The file reference in "{field}" must be a relative path inside the deck folder. | Use a path such as "images/shot.png" without "..", a scheme or a leading slash. |
| `E_SCHEMA_INVALID_COLOR` | The colour in "{field}" must be hex, rgb() or hsl(). | Use a value such as "#0a1122" or "rgb(10 17 34)". |
| `E_SCHEMA_INVALID_FONT` | The font name in "{field}" may only contain letters, digits, spaces and hyphens. | Use a plain family name such as "Inter". |
| `E_SCHEMA_INVALID_LENGTH` | The length in "{field}" must be a number with rem, em or px. | Use a value such as "0.75rem". |
| `E_SCHEMA_TABLE_ROW_WIDTH` | Row {row} has {count} cells but the table has {columns} columns. | Give every row exactly {columns} cells. |
| `E_SCHEMA_TABLE_HIGHLIGHT_RANGE` | The highlighted column {index} does not exist. | Use a column number from 1 to {columns}, or a list of up to two such numbers. |
| `E_SCHEMA_CODE_TOO_MANY_LINES` | The code has {count} lines, the limit is {max}. | Show only the relevant lines. |
| `E_SCHEMA_CODE_LINE_TOO_LONG` | Line {line} of the code has {length} characters, the limit is {max}. | Break the line or shorten it. |
| `E_SCHEMA_HIGHLIGHT_OUT_OF_RANGE` | Highlighted line {line} is outside the code ({count} lines). | Use line numbers from 1 to {count}. |
| `E_SCHEMA_CALLOUT_LINES` | The lines of a callout must be a line, a range or a list such as "6", "20-22" or "8,14". | Write up to {max} lines or upward ranges, joined by commas. |
| `E_SCHEMA_CALLOUT_OUT_OF_RANGE` | Callout line {line} is outside the code ({count} lines). | Use line numbers from 1 to {count}. |
| `E_SCHEMA_CODE_TOO_BIG` | The code has {count} lines and its longest line has {longest} characters, which does not fit at a readable size. | Keep to about {lines} lines of up to {length} characters, drop the caption or the callouts, or split the code over two slides. |
| `E_SCHEMA_DUPLICATE_KEY` | The key "{key}" appears twice. | Remove one of them. |
| `E_SCHEMA_SCHEMA_INVALID` | The value in "{field}" is invalid: {detail} | Check the reference. |
| `E_SCHEMA_TOO_MANY_WORDS` | The text in "{field}" has {count} words, the limit is {max}. | Cut it to {max} words or move detail into the notes. |
| `E_SCHEMA_VERSION_INVALID` | schemaVersion must be a whole number of 1 or more. | Set "schemaVersion: {current}". |
| `E_SCHEMA_VERSION_UNSUPPORTED` | The deck uses schemaVersion {found}, this pnyx reads up to {current}. | Update pnyx to a newer version. |
| `E_SCHEMA_CARDS_FOUR_WORDS` | Four to six cards are only allowed with at most {max} words in each body, card {card} has {count}. | Use three cards or shorten every body to {max} words. |
| `E_SCHEMA_NOTES_RESERVED` | The notes contain a line that is only "---", which would end the slide. | Remove the line or write it as "- - -". |
| `E_SCHEMA_RESERVED_NAME` | The name "{name}" is reserved for the renderer. | Do not start class names or ids with "pnx-" or "s-". |
| `E_SCHEMA_BACKGROUND_INVALID` | The background "{detail}" is not a preset, a colour, "image:<path>" or "video:<path>". | Use a preset such as "aurora", a colour such as "#112233", or "image:images/bg.jpg". |
| `E_SCHEMA_DATA_INVALID` | The data of the custom slide has too many keys. | Keep the data to the fields that the layout declares. |
| `E_SCHEMA_CHART_POINTS` | Series {series} has {count} values but the chart has {labels} labels. | Give every series exactly one value per label. |
| `E_SCHEMA_CHART_VALUE` | The value "{value}" {reason}. | Write a plain number such as 12 or 12.5. Quote nothing but numbers, and leave out thousands separators and units (use "unit"). |
| `E_SCHEMA_CHART_SHAPE` | This chart is not valid: {reason}. | Change the chart as the reason says, or choose another "kind". |
| `E_SCHEMA_CHART_HIGHLIGHT` | The highlight "{highlight}" matches nothing in the chart. | Use {options}. |
| `E_SCHEMA_DIAGRAM_KIND` | The diagram starts with "{found}", which is not an allowed kind. | Start the source with one of {allowed}. |
| `E_SCHEMA_DIAGRAM_FORBIDDEN` | The diagram source contains {what}. | Remove it. The deck theme styles diagrams, and a source cannot set themes, styles, links or scripts. |
| `E_SCHEMA_DIAGRAM_TOO_BIG` | The diagram is too big: {detail}. | Split it into two slides or leave out detail. |
| `E_SCHEMA_HIGHLIGHT_SPEC` | The highlight steps are not valid: {reason}. | Write steps like "1-3\|5\|7-9": ranges with "-", several parts with ",", the next step after "\|". |
| `E_SCHEMA_ICON_INVALID` | The icon "{icon}" is not written as :icon{name} or :icon{pack:name}. | Use lower-case letters, digits and hyphens, for example :icon{lucide:rocket}. |
| `E_SCHEMA_LANG_INVALID` | The language tag "{lang}" is not valid. | Use a BCP 47 tag such as "de", "en-GB" or "ru". |
| `E_SCHEMA_VIDEO_SOURCE` | A video slide needs exactly one source, found {count}. | Set one of "src", "youtube" or "vimeo". |
| `E_SCHEMA_VIDEO_FORMAT` | The video file "{src}" is not an mp4 or webm file. | Use a file that ends in .mp4 or .webm. |
| `E_SCHEMA_VIDEO_ID` | The value in "{field}" is not a {provider} video id. | Use the video id: {rule}. |
| `E_SCHEMA_VIDEO_AUTOPLAY` | Autoplay is not available for a {provider} video, the click starts it. | Remove "autoplay". |
| `E_SCHEMA_VIDEO_RANGE` | The end of the video ({end} s) is not after its start ({start} s). | Make "end" larger than "start" or remove it. |
| `E_SCHEMA_DEMO_TARGET` | A demo slide needs a "url" or an "app". | Set "url" to the page to open or "app" to the program to switch to. |
| `E_SCHEMA_DEMO_URL` | The address in "{field}" is not allowed. Only https, and http on this computer, are. | Use an https:// address without a user name, or http:// with localhost, 127.0.0.1 or [::1]. |
| `E_SCHEMA_DEMO_EMBED_URL` | The mode "embed" shows a page, so it needs a "url". | Set "url" or use the mode "window". |
| `E_SCHEMA_DEMO_QR` | A QR code needs a public https address, a local address means nothing to the audience. | Use an https:// "url" or set "qr" to false. |
| `E_SCHEMA_LAYER_IMAGE` | The layer "{src}" is not a picture file. | Use a PNG, JPEG, WebP, GIF or SVG file from the deck or theme folder. |
| `E_SCHEMA_LAYER_TYPE` | The layer names the slide type "{name}", which does not exist. | Use "all", "content" or slide types from: {types}. |
| `E_SCHEMA_SLIDE_NUMBER_FORMAT` | The slide number format can only hold plain text and the tokens {tokens} in braces. | Write it like "{n} / {total}", with at least {n} or {nn}, or use true for that format. |
| `E_SCHEMA_STEPS_CYCLE_WORDS` | A ring card fits about {max} words, step {step} has {count}. | Shorten the text to {max} words, or use flow: line, and check the render for overflow. |
| `E_SCHEMA_STEPS_DRIVE` | drive, interval or repeat change nothing here: drive moves the light of animate: pulse or travel, interval and repeat time drive: auto. | Add animate: pulse or travel, set drive: auto for interval and repeat, or remove them. |
| `E_SCHEMA_STEPS_TWO_DRIVERS` | drive: auto and build: items would both move this slide. | Use drive: click to light one step per key press, or remove build: items. |
| `E_SCHEMA_STEPS_CYCLE_COMMAND` | Step {step} has a command, and the cards of a ring have no room for one. | Use flow: line for steps with commands, or move the command into the notes. |
| `E_SCHEMA_STEPS_COMMAND_LINES` | The command of step {step} has {count} lines, and with {steps} steps a command fits {max}. | Keep the command to {max} lines, use fewer steps, or move the rest into the notes. |
| `E_SCHEMA_SCENE_REF` | The {kind} "{id}" does not exist in this scene. | Use the id of a {kind} that the scene defines: {known}. |
| `E_SCHEMA_SCENE_DUPLICATE_ID` | The id "{id}" is used twice in this scene. | Give every node, edge, group and packet its own id. |
| `E_SCHEMA_SCENE_ROUTE` | The packet path goes from "{from}" to "{to}", but no edge connects them. | Add an edge between the two nodes, or change the path. |
| `E_SCHEMA_SCENE_LAYOUT` | The node "{id}" {detail}. | Add lanes to the scene, or use another layout. |
| `E_SCHEMA_SCENE_DRIVE` | The scene sets {detail}. | A scene moves by its own steps: leave out build: items. |
| `E_SCHEMA_SCENE_STEP` | Step {step} {detail}. | Set slider in a step only when the scene has a node with shape: slider. |

## Theme errors

A theme name or file cannot be found.

| Code | Message | Fix |
| --- | --- | --- |
| `E_THEME_UNKNOWN` | Theme not found: "{name}" in "{field}". Built-in themes: {themes}. | Use one of the built-in themes, or the path of a theme.pnyx file such as "themes/mine/theme.pnyx". |

## Lint warnings

The deck is valid but likely not what you want.

| Code | Message | Fix |
| --- | --- | --- |
| `E_LINT_MISSING_NOTES` | Slide {slide} has no speaker notes. | Add a "Notes:" section with what you will say. |
| `E_LINT_TIMING_MISMATCH` | Slide timings add up to {total} s, the planned duration is {planned} s. | Adjust the slide timings or the duration. |
| `E_LINT_DUPLICATE_ID` | The id "{id}" is used by more than one slide. | Give each slide its own id. |
| `E_LINT_EMPTY_TEXT` | The text in "{field}" renders as nothing. | Write some text or remove the field. |
| `E_LINT_PLACEHOLDER_TEXT` | The text in "{field}" is still a placeholder: "{phrase}". | Replace it with the real text, or remove the slide. |
| `E_LINT_NOTES_CUE_UNKNOWN` | Line {line} of the notes of slide {slide} starts with "[{word}]", which is not a cue. It stays plain text. | Use one of {allowed}, with the argument that cue takes, or start the line with other text. |
| `E_LINT_NOTES_CUE_EMPTY` | The "[{word}]" cue in line {line} of the notes of slide {slide} has no text. | Write what to do, ask or point at after the cue. |
| `E_LINT_NOTES_CUE_POINT_RANGE` | The "[point {item}]" cue in the notes of slide {slide} names an item the slide does not have. It lists {count}. | Use an item number from 1 to {count}, or remove the cue. |
| `E_LINT_NOTES_TOO_MANY_CUES` | The notes of slide {slide} hold {count} cues, more than {max}. | Keep the cues that matter and write the rest as plain notes. |
| `E_LINT_OVERFLOW` | Content of slide {slide} is {measured} px taller or wider than its frame ({selector}). | Split the slide, shorten the text or move detail into the notes. |
| `E_LINT_OUTSIDE_SAFE_AREA` | {selector} reaches {measured} px into the margin of slide {slide}, the safe area keeps {limit} px free. | Shorten the content so it stays inside the safe area. |
| `E_LINT_FONT_TOO_SMALL` | Text in {selector} is {measured} px, the minimum is {limit} px. | Shorten the text instead of shrinking it, or split the slide. |
| `E_LINT_LOW_CONTRAST` | Text in {selector} has a contrast of {measured}:1, at least {limit}:1 is needed. | Use a theme colour with more contrast against the background or put the text on a plain surface. |
| `E_LINT_ORPHAN_WORD` | The last line of {selector} has one word. | Rephrase the text so the last line has at least {limit} words. |
| `E_LINT_IMAGE_LOW_RES` | The image {selector} has {measured} px and is shown {limit} px wide. | Use an image that is at least {limit} px wide. |
| `E_LINT_IMAGE_DISTORTED` | The image {selector} is stretched by {measured} percent. | Use an image with the aspect ratio of its frame or set a crop with the image options. |
| `E_LINT_ASSET_MISSING` | The file {selector} did not load. | Check the path, copy the file into the deck folder and render again. |
| `E_LINT_ASSET_BLOCKED` | The page blocked or tried to load {selector}. | Use files from the deck folder only. The page may load nothing from the network. |
| `E_LINT_TITLE_MISALIGNED` | The title of slide {slide} starts {measured} px from the title position of other {limit} slides. | Use the same layout settings for slides of one type. |
| `E_LINT_OFF_GRID` | {selector} is {measured} px off the {limit} px grid. | Use spacing and sizes that are multiples of {limit} px. |
| `E_LINT_CARD_HEIGHT` | The cards in {selector} differ in height by {measured} px. | Give the cards a similar amount of text or use the layout that equalises them. |
| `E_LINT_TEXT_OVERLAP` | The text of {selector} overlaps other text by {measured} px. | Shorten the text or split the slide. |
| `E_LINT_OFF_TOKEN_COLOR` | {selector} uses the colour {measured}, which is not a theme token. | Use theme colours only. |
| `E_LINT_TOO_MANY_FONTS` | Slide {slide} uses {measured} font families, the limit is {limit}. | Use the heading and the body font of the theme only. |
| `E_LINT_TOO_MANY_SIZES` | Slide {slide} uses {measured} font sizes, the limit is {limit}. | Remove text that needs its own size or split the slide. |
| `E_LINT_CYRILLIC_GLYPHS` | The font of {selector} has no Cyrillic glyphs. | Choose a theme with a Cyrillic font. |
| `E_LINT_TOO_DENSE` | Text covers {measured} percent of slide {slide}, the limit is {limit} percent. | Split the slide or move detail into the notes. |
| `E_LINT_LOW_FILL` | Content fills {measured} percent of slide {slide}, at least {limit} percent is expected. | Use a layout that fits the amount of content or add a visual. |
| `E_LINT_COLUMN_IMBALANCE` | The shortest column of slide {slide} is {measured} percent of the tallest, at least {limit} percent is expected. | Balance the content of the columns. |
| `E_LINT_TITLE_WRAPS` | The title of slide {slide} wraps to {measured} lines, the limit is {limit}. | Shorten the title. |
| `E_LINT_REPEATED_LAYOUT` | Slide {slide} is number {measured} in a row with the same layout, the limit is {limit}. | Use a different slide type for part of the content. |
| `E_LINT_HERO_STREAK` | Slide {slide} is number {measured} in a row of large-type slides, the limit is {limit}. | Insert a slide with detail or a visual. |
| `E_LINT_NO_VISUAL` | Slide {slide} has text only. | Add an image, a chart-like layout, cards or a stat. |
| `E_LINT_EMOJI` | {selector} contains {measured} emoji. | Use a card icon or an image instead. |
| `E_LINT_CENTRED_BODY` | Body text in {selector} is centred. | Align body text to the left. |
| `E_LINT_PRESENTER_TEXT` | Slide {slide} shows text meant for the speaker: {selector}. | Move it into the notes. |
| `E_LINT_NOTES_TOO_LONG` | The notes of slide {slide} have {measured} words, the limit is {limit}. | Write cues, not a script. |
| `E_LINT_NOTES_PACE` | The notes of slide {slide} need {measured} s to read, the slide has {limit} s. | Shorten the notes or give the slide more time. |
| `E_LINT_MOTION_NOT_REDUCED` | {measured} animations keep running with reduced motion on slide {slide}. | Stop motion under prefers-reduced-motion. |
| `E_LINT_RESERVED_NAME` | Custom content in slide {slide} uses the reserved name {selector}. | Rename it. Names that start with pnx- belong to pnyx. |
| `E_LINT_CUSTOM_CODE` | Custom content in slide {slide} contains {selector}. | Remove it. Custom content may not run or load code. |
| `E_LINT_EXTERNAL_URL` | {file} loads {selector} from the network. | Use files from the deck folder only. |
| `E_LINT_CSP_MISSING` | {file} has no Content-Security-Policy. | Render the deck with pnyx again. |
| `E_LINT_BROWSER_UNAVAILABLE` | The browser lint cannot start a browser: {detail} | Run "npm install -D playwright-core" and "npx playwright install chromium", or set PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH. |
| `E_LINT_PAGE_FAILED` | The rendered page could not be measured: {detail} | Render the deck again and check that index.html opens in a browser. |
| `E_LINT_VIDEO_NO_POSTER` | The video on slide {slide} has no poster, so the slide shows a blank frame before play. | Add "poster" with an image from the deck folder. |
| `E_LINT_VIDEO_AUTOPLAY_SOUND` | The video on slide {slide} autoplays with sound, a browser may block that. | Set "muted: true" or remove "autoplay". |
| `E_LINT_VIDEO_LONG` | The video on slide {slide} runs {minutes} minutes. | Set "end" to show only the part you need. |
| `E_LINT_DEMO_FRAMING_UNKNOWN` | Most sites refuse to be shown inside a page, and pnyx cannot check that for {host}. The mode "embed" is meant for your own app on localhost. | Use the mode "window" for a site you do not run. The overlay keeps an Open in window link either way. |
| `E_LINT_SCENE_OUTSIDE_CANVAS` | The {kind} "{id}" reaches outside the canvas of {w} by {h}. | Move it with "at" or make the canvas larger. |
| `E_LINT_SCENE_NODE_OVERLAP` | The nodes "{a}" and "{b}" overlap. | Move one of them, or make them smaller with "size". |
| `E_LINT_SCENE_EDGE_CROSSES` | The edge from "{from}" to "{to}" passes through the node "{id}". | Use route: orthogonal, curve or arc-over, or add a "via" point around the node. |
| `E_LINT_SCENE_LABEL_FIT` | The label of "{id}" is about {need} units wide, its node is {width}. | Shorten the label or give the node a larger "size". |
| `E_LINT_SCENE_MOTION_DENSITY` | The scene moves {count} things at once. | Fewer moving things are easier to follow: drop a packet, a trail or an idle effect. |

## Operation errors

A batch of operations cannot be applied.

| Code | Message | Fix |
| --- | --- | --- |
| `E_OP_TOO_MANY` | The batch has {count} operations, the limit is {max}. | Send several smaller batches. |
| `E_OP_UNKNOWN_OPERATION` | Unknown operation "{type}". | Use one of {allowed}. |
| `E_OP_TARGET_NOT_FOUND` | No slide matches "{target}". Known ids: {ids}. | Use a slide id or a slide number from 1 to {count}. |
| `E_OP_TYPE_CHANGE` | A slide of type "{from}" cannot become "{to}" through an update. | Remove the slide and add a new one. |
| `E_OP_POSITION_INVALID` | The position "{position}" is outside the deck of {count} slides. | Use a position from 1 to {max}. |
| `E_OP_ID_EXISTS` | A slide with the id "{id}" already exists. | Choose another id or omit it. |

## Trust errors

A feature needs a higher trust level, the sanitizer or the CSS scoper refused content, or a deck asks for network access that the owner has not accepted.

| Code | Message | Fix |
| --- | --- | --- |
| `E_TRUST_REQUIRED` | {feature} needs the trust level "{needed}", this deck is "{level}". | Ask the person who owns the deck, then set "trust: {needed}" in the frontmatter. |
| `E_TRUST_CONFIRM_REQUIRED` | The batch raises the trust level from "{from}" to "{to}" without confirmation. | Ask the person who owns the deck. Only after a yes, repeat the batch with confirmTrust set. |
| `E_TRUST_HTML_TAG` | The HTML tag <{tag}> is not allowed and was removed. | Use structure, text, svg and img tags only. Scripts, styles, frames and forms are never allowed. |
| `E_TRUST_HTML_ATTR` | The attribute "{attr}" on <{tag}> was removed: {reason}. | Use class, a safe inline style, a https, mailto or relative link, or an image from the deck folder. |
| `E_TRUST_HTML_STYLE` | A style declaration on <{tag}> was removed ({reason}). The other declarations of the style stay. | Use a property from the sanitizer reference, or move the rule into custom.css or a layout. |
| `E_TRUST_HTML_LIMIT` | The HTML exceeds a limit: {detail}. | Shorten or split the HTML, or move the content to typed slides. |
| `E_TRUST_CSS_REJECTED` | The CSS was rejected: {detail}. | Remove @import, external url(), expression() and rules that target html, body or :root. |
| `E_TRUST_CSS_LIMIT` | The CSS exceeds a limit: {detail}. | Shorten the stylesheet. |
| `E_TRUST_FILE_IGNORED` | The file "{file}" was ignored because the deck trust level is "{level}". | Set "trust: {needed}" in the frontmatter, after asking the person who owns the deck. |
| `E_TRUST_CUSTOM_CODE` | This deck runs {count} local script file(s) under the trust level "custom". | Check the scripts before you present. They cannot reach the network. |
| `E_TRUST_NET_NOT_ACCEPTED` | Slide {slide} wants to load {host}. It is shown as a link. | Run with --accept-network {preset}, or set it once in pnyx.config.yaml (presets only), after you decided that the deck may contact that host. |
| `E_TRUST_NET_ACCEPTED` | This deck can load content from {hosts}. These sites can see your IP address and that you opened the deck. | No action needed. Online players need the deck served over http (dev, present or serve), a file opened from disk shows links. Offline, build without --accept-network so these slides become link cards. |
| `E_TRUST_NET_UNUSED` | The accepted host {host} is not used by any slide. | Remove it from --accept-network or network.accept. |
| `E_TRUST_NET_HOST_INVALID` | The accepted host "{host}" is not allowed. | Use youtube, vimeo or one exact origin such as https://demo.example.com. Plain http is for localhost, 127.0.0.1 and [::1] only. No wildcards, paths or user names. |
| `E_TRUST_NET_CUSTOM_REFUSED` | This deck has the trust level "custom", so the accepted hosts {hosts} are ignored and its video and demo slides are links. | A deck that runs its own scripts never gets frames. Use the level "strict" or "extended" for slides that load a player. |
| `E_TRUST_NET_CONFIG_IGNORED` | The entry "{host}" in {file} was ignored. A project file can accept the presets youtube and vimeo only. | Pass it as --accept-network {host}, or set PNYX_ACCEPT_NETWORK. |
| `E_TRUST_FREE_MODE` | Free mode: this deck builds at the trust level "{level}", set by {source}. Fit, density and word limits are warnings. | No action needed. Remove the setting to build at the level the deck declares. |
| `E_TRUST_CAPPED` | The deck asks for the trust level "{asked}", the owner allows up to "{ceiling}" ({source}). It builds at "{ceiling}". | Ask the person who owns the machine to raise the setting, or lower "trust" in the frontmatter. |
| `E_TRUST_CONFIG_IGNORED` | The trust level "{level}" in {file} was ignored. A project file can set strict or extended only. | Pass it as --trust {level}, or set PNYX_TRUST. |

## Template errors

A deck template cannot be filled, or a layout template is wrong.

| Code | Message | Fix |
| --- | --- | --- |
| `E_TEMPLATE_VAR_UNKNOWN` | The placeholder "{name}" is not declared by the template. | Declare it under "variables" or remove it. |
| `E_TEMPLATE_VAR_MISSING` | The variable "{name}" has no value. | Provide a value for "{name}". |
| `E_TEMPLATE_VALUE_INVALID` | The value for "{name}" is invalid: {detail} | Provide a value that matches the variable type. |
| `E_TEMPLATE_TOO_MANY` | The template has {count} placeholders, the limit is {max}. | Reduce the number of placeholders. |
| `E_TEMPLATE_SYNTAX` | Layout template, position {position}: {detail}. | Use {{field}}, {{{md field}}}, {{#each}}, {{#if}}, {{icon "name"}} and {{asset "path"}} only. |
| `E_TEMPLATE_LIMIT` | Layout template limit reached: {detail}. | Simplify the template or shorten the lists it loops over. |
| `E_TEMPLATE_PARTIAL` | The component "{name}" does not exist or nests too deeply. | Add components/{name}.html or remove the reference. |
| `E_TEMPLATE_RESOURCE` | The {kind} "{name}" in the layout template does not exist. | Pick a name from the icon registry, or add the file to the deck folder. |
| `E_TEMPLATE_DATA` | The data of the slide does not match the layout "{layout}": {detail}. | Fill the fields that layouts/{layout}/layout.pnyx declares. |
| `E_TEMPLATE_UNKNOWN_LAYOUT` | There is no layout named "{layout}". | Add layouts/{layout}/layout.html or use one of: {available}. |

## Data file errors

A `.pnyx` file (marks, session, batch, settings, theme, template, layout) cannot be read.

| Code | Message | Fix |
| --- | --- | --- |
| `E_FILE_NOT_JSON` | The file is not valid JSON: {detail}. | A .pnyx file starts with a header (a kind and a version), then the body. See docs/reference/pnyx-files.md. |
| `E_FILE_NOT_YAML` | The file is not valid YAML: {detail}. | Fix the syntax at the line named above. A .pnyx file body is YAML 1.2, and JSON is valid YAML. |
| `E_FILE_HEADER_EXPECTED` | The file has no header, but a {kind} file starts with "pnyx: {kind}" and "v: 1". | Add `pnyx: {kind}` and `v: 1` as the first two lines, or run `pnyx migrate --write`. |
| `E_FILE_KIND_MISMATCH` | The file is a "{found}" file, but a "{expected}" file is needed here. | Change the header to `pnyx: {expected}`, or use the right file. |
| `E_FILE_HEADER_MISSING` | The file has no "pnyx" kind or no "v" version at the top. | Start the file with { "pnyx": "<kind>", "v": 1 }. |
| `E_FILE_KIND_UNKNOWN` | The kind "{kind}" is not known. The kinds are {known}. | Use one of the known kinds, or update pnyx if the file comes from a newer version. |
| `E_FILE_VERSION_UNSUPPORTED` | The {kind} file has version {found}, this pnyx reads up to {supported}. | Update pnyx, or restore an older copy of the file. |
| `E_FILE_PAYLOAD_INVALID` | The {kind} file "{file}" is not valid at "{field}": {detail}. | Fix the value. `pnyx schema {kind}` prints the JSON Schema of the kind. |

## Render issues

The deck is valid but the output has a problem or a limit was reached.

| Code | Message | Fix |
| --- | --- | --- |
| `E_RENDER_THEME_UNKNOWN` | The theme "{theme}" is not a built-in theme. | Use one of {allowed} or pass a validated theme file. |
| `E_RENDER_THEME_CONTRAST` | The colours {pair} have a contrast of {ratio}:1, the minimum is {min}:1. | Pick a lighter or darker value for one of the two colours. |
| `E_RENDER_FONT_MISSING` | The font file "{src}" of the theme was not provided. | Add the file to the assets or remove it from fontFiles. |
| `E_RENDER_CYRILLIC_FONT` | The text contains Cyrillic letters and the font "{family}" has none, so "{fallback}" is used. | Choose a theme with Cyrillic support or accept the fallback font. |
| `E_RENDER_IMAGE_MISSING` | The image "{src}" was not provided. | Put the file in the deck folder at that path. |
| `E_RENDER_IMAGE_INVALID` | The image "{src}" is not a supported image: {detail} | Use a PNG, JPEG, WebP, GIF or SVG file under {max} MB. |
| `E_RENDER_IMAGE_UNUSED` | The file "{src}" is not used by any slide. | Remove the file or reference it from an image slide. |
| `E_RENDER_IMAGE_SMALL` | The image "{src}" is {width} px wide, at least {min} px looks sharp on a projector. | Use a larger image. |
| `E_RENDER_QR_TOO_LONG` | The address is {length} bytes long, a QR code holds at most {max}. | Use a shorter address, for example a redirect. |
| `E_RENDER_ANIM_UNKNOWN` | The animation preset "{name}" is not defined, so the element will not animate. | Use a built-in preset such as fade-up, or define the keyframes in the theme pack. |
| `E_RENDER_ICON_UNKNOWN` | The icon "{icon}" is not in the icon registry.{suggestion} | Pick a name from the icon list, or add a pack under "icons/" in the project. |
| `E_RENDER_DIAGRAM_NO_RENDERER` | This diagram slide has no picture, because no diagram renderer is available: {detail} | Install Playwright and Mermaid (npm install --save-dev playwright mermaid), then build again. A built deck needs neither. |
| `E_RENDER_DIAGRAM_FAILED` | Mermaid could not draw the diagram: {detail} | Fix the syntax of the source, and check it in the Mermaid live editor. |
| `E_RENDER_DIAGRAM_UNSAFE` | The diagram image has content that is not allowed: {detail}. | Draw the diagram again with the pnyx diagram renderer. Do not paste SVG from another tool. |
| `E_RENDER_VIDEO_MISSING` | The video "{src}" was not provided. | Put the file in the deck folder at that path. |
| `E_RENDER_VIDEO_INVALID` | The video "{src}" is not a supported video: {detail} | Use an mp4 or webm file. |
| `E_RENDER_VIDEO_TOO_LARGE` | The video "{src}" is {size} MB, more than the {max} MB that {output} takes. | Use a smaller video, or build a folder instead of a single file. |
| `E_RENDER_VIDEO_UNUSED` | The video "{src}" is not used by any slide. | Remove the file or reference it from a video slide. |
| `E_RENDER_LAYER_UNSAFE` | The layer "{src}" is an SVG with scripts, event handlers or links to other files. | Export the drawing as a plain SVG with shapes only, or as a PNG. |
| `E_RENDER_LAYER_STRONG` | The layer "{src}" sits at opacity {opacity} behind text with no scrim, so the text can be hard to read. | Lower the opacity, add a scrim of at least {scrim}, or place the layer in a corner. |
