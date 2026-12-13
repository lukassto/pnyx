# Media and motion

Read this when a deck needs a video, a live demo or animation.

## Video and demos

- A `video` slide takes a local `src`, or a `youtube` or `vimeo` id, with a local `poster`.
- A `demo` slide takes a `url` or an `app` cue. Keys: `U` opens the demo, `K` plays the video.
- A player from a site loads only after the person accepted the host. Never set `--accept-network`, `network.accept` or `PNYX_ACCEPT_NETWORK`, and never put a network setting into `deck.md`. Until then the slide is a link card and `E_TRUST_NET_NOT_ACCEPTED` is expected.
- If the person wants the player, tell them to run `npx @pnyx/cli present --accept-network youtube`.

## Motion

Motion works at trust `strict`:

- Per slide: `transition`, `anim`, `build`, `background` and `layers`.
- In a theme: `layers`, `motion`, `brand.slideNumber` and `brand.progress`.
- On `steps`: `flow: cycle` and `animate: pulse` or `travel`.
- The `scene` slide for a diagram that moves. For a creative deck read `creative.md` first.

Run `pnyx layout show <type>` for the limits of each field before you use it.

## Speaker note cues

Put an action on a line of its own with a cue word: `[do]`, `[demo]`, `[ask]`, `[point N]`, `[pause 5s]` or `[time 2m]`.
