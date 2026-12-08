# Embed video and live demos

## YouTube in 3 steps

1. Add a `video` slide with the id and a poster picture from your deck folder: `youtube: a1B2c3D4ecQ` and `poster: images/clip.png`.
2. Present over http with the host accepted: `npx @pnyx/cli present --accept-network youtube`.
3. Click the play button on the slide, or press `K`. The player loads only then.

Without step 2 the slide is a card with the poster and a link, and the build says so. A deck opened from disk (`file://`) shows links too, so open it with `dev`, `present` or `serve`.

## Before you present

- A local mp4 plays offline. Check it once with the network off.
- A player of YouTube or Vimeo needs the network. Offline, build without `--accept-network`: the slides become link cards and nothing waits for a connection.
- Press `K` or click play once before the talk to see the player load, and note that keys then go to the player until you click the slide margin or press `K`.
- Start a demo app before the talk and open its slide once. Keep the Open demo button as the way out.
- Do the whole run in the window you will present in, with the flag you will present with.

## How do I play a video from a file?

Use a `video` slide with a file from the deck folder. mp4 (H.264 and AAC) and webm work in every current browser.

```
::: video
id: import-in-one-minute
title: The import in one minute
src: media/clip.mp4
poster: images/clip-poster.png
muted: true
loop: true
caption: A local file plays from the deck folder, no network needed
:::
```

The video has the controls of the browser and no download button. `poster` is the picture shown before play. Add one, otherwise the slide shows a blank frame and lint hints at it (`E_LINT_VIDEO_NO_POSTER`). `autoplay: true` starts the video when the slide comes on show, and the browser lets that happen only with `muted: true`. Leaving the slide pauses the video. Key `K` plays or pauses the video of the slide on show.

A single-file build puts the video into the page as a data address, so it takes files up to 16 MB (`E_RENDER_VIDEO_TOO_LARGE`). A folder build copies the file and only warns above 200 MB. The speaker page shows the poster with a label and never loads the file. Print and PDF show the poster.

## How do I show a YouTube or Vimeo video?

Name the video by its id. A pasted link works too, pnyx reads the id from it.

```
::: video
id: keynote-recording
title: The recording
youtube: a1B2c3D4ecQ
start: 120
poster: images/keynote.png
:::
```

For Vimeo, quote the id so YAML keeps it text. An unlisted video also needs its `hash`, the part after the id in its link:

```
::: video
id: team-introduction
vimeo: "76979871"
hash: 8272103f6e
poster: images/team.png
:::
```

By default such a slide is a card with the poster and a link to the video on its site, and the build prints `E_TRUST_NET_NOT_ACCEPTED`. Nothing is requested from the site, and the deck builds as usual. To play the video inside the deck, accept the site, see the next section. Then the slide shows the poster and a play button, and the player frame is created when you click it. Nothing is requested before that click, and pnyx never fetches a thumbnail, so `poster` is a file of yours. Key `K` clicks the play button for you.

Once you click into the player, the keys go to the player and not to the deck. The deck says so when the player has loaded. Click the margin of the slide, or press `K`, to get the keys back. If the player does not load within 12 seconds, or the browser is offline, the frame is taken away and the link above it stays, with a note.

YouTube plays from the address `youtube-nocookie.com`. That mode keeps YouTube from setting its cookies before the click, and it still runs YouTube code in the frame once you play. A frame has the sandbox `allow-scripts allow-same-origin`, no pop-ups and no forms.

A deck opened from disk (`file://`) has no origin to send, so YouTube answers with error 153 and Firefox shows nothing. In that case the click shows a hint and the link stays. Open the deck over http instead, with `npx @pnyx/cli present`, `npx @pnyx/cli dev` or `npx @pnyx/cli serve`, or host the build folder.

## How do I allow a host?

Network access is off by default. The owner of the machine turns it on for named hosts, in one of three places. The flag wins over the environment, and the environment over the project file.

```sh
npx @pnyx/cli present --accept-network youtube,vimeo
PNYX_ACCEPT_NETWORK=youtube npx @pnyx/cli build
```

```yaml
# pnyx.config.yaml
network:
  accept:
    - youtube
    - vimeo
```

An entry is `youtube` (the origin `https://www.youtube-nocookie.com`), `vimeo` (`https://player.vimeo.com`) or one exact origin such as `https://demo.example.com` or `http://localhost:5173`. Plain `http` is for `localhost`, `127.0.0.1` and `[::1]` only. Wildcards, paths and user names are refused (`E_TRUST_NET_HOST_INVALID`), and so are numeric hosts such as `https://2130706433`.

A `pnyx.config.yaml` in or above the folder of a deck can come with a deck you received, so the project file may name only the presets `youtube` and `vimeo`. An exact origin in a project file is ignored, with a warning that names the file and the entry. Pass such an origin with the flag or `PNYX_ACCEPT_NETWORK`. The notice `E_TRUST_NET_ACCEPTED` names the source of each host: the flag, the environment or the project file. There is no user-level config file yet. The server of `dev`, `present` and `serve` cannot be accepted as a host of its own deck, and a deck that runs its own scripts (`trust: custom`) never gets a frame: its accepted hosts are ignored and the slides stay links (`E_TRUST_NET_CUSTOM_REFUSED`). The flag works on `build`, `dev`, `present`, `serve` and `lint`.

The setting is not in `deck.md`. A deck is the file an agent writes and a stranger can send you, so it must not be able to grant itself access. A `network` key in a deck is an error. The MCP tools never set it either. When an agent needs a video player, it asks you to run the command with the flag.

What changes with an accepted host:

- The page policy gets one more rule, `frame-src`, with the accepted hosts that a slide uses. A host that no slide uses is not added, and the build says so (`E_TRUST_NET_UNUSED`). Every other rule of the policy stays as it is.
- The deck page sends the origin as referrer, because YouTube refuses a player without one.
- The build prints `E_TRUST_NET_ACCEPTED` with the hosts. Those sites can see your IP address and that you opened the deck. Play from a network you trust, or use the link cards offline.
- The page data lists the hosts, and `--json` of `build` has a `network` entry with `accepted`, `unused` and `blocked` hosts.

The policy is fixed when the deck is built. `npx @pnyx/cli serve` therefore reads the policy of the built page and stops with `E_CLI_SERVE_NET_NOT_ACCEPTED` when it names a host that you did not accept in this command.

## How do I show a live demo?

Use a `demo` slide. It shows a title, a line of text, the address, a large Open demo button and the hint to press `U`.

```
::: demo
id: live-dashboard
title: Live dashboard
url: http://localhost:5173
mode: embed
text: Import the sample file and watch the chart fill.
:::
```

- `mode: window` (the default) opens the address in a new window, without the opener and the referrer. It always works and needs no accepted host. Press `U` or click the button.
- `mode: embed` is meant for your own app on `localhost`. Most other sites refuse to be framed. It shows the page inside the deck, above the slides, with a bar of the deck that says Back, shows the address and has an Open in window link. It needs the host accepted, here `--accept-network http://localhost:5173`. Without that it is the window button. Press `U` to open the page and `U` or `Esc` to return to the same slide. The deck never navigated, so the slide and the build step are as you left them. The frame exists only while the page is open, so the app stops polling when you close it.
- `app: Terminal` shows the cue "Switch to Terminal". pnyx never starts a program. Return with the system, Alt+Tab or Cmd+Tab. Use `--size` and `--position` of `present` for a second screen instead of `--fullscreen`, so the other windows stay reachable.
- `qr: true` adds a QR code of an https address, so the audience can follow along on a phone.

Once you click into the embedded page, the keys go to that page, and `U` and `Esc` do not work there. Use the Back bar of the deck, or click outside the frame. Many sites refuse to be shown inside another page. The browser gives no way to detect that, so lint hints at it (`E_LINT_DEMO_FRAMING_UNKNOWN`) and the address stays on the slide as the way out. A page on `localhost` is yours, so it can allow the frame.

The speaker page opens no frame. It shows a chip "Demo open" while the deck page has the demo open. `U` on the speaker page opens or closes an embedded demo on the deck page, and a click on the chip closes it. For a demo in a window, `U` on the speaker page opens the address in a new window from the speaker page itself, and `K` there reminds you to press `K` on the deck page. A demo that was left open by an earlier run is not shown again when the deck page starts.

A page on `localhost` is an app on your machine. Accept only ports you started.

## Where are the limits?

The fields and limits are in the [deck format reference](../reference/format.md#video), the keys in the [keyboard reference](../reference/keyboard.md), the codes in [error codes](../reference/error-codes.md) and the reasons in [ADR 0063](../adr/0063-video-and-demo-slides-with-opt-in-network.md). The [threat model](../explanation/threat-model.md) says what an accepted host can and cannot do.
