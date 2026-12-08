---
schemaVersion: 1
title: Video and live demos
lang: en
duration: 8
theme: cyan-mint
---

::: title
id: video-and-live-demos
title: Video and live demos
subtitle: Show a clip, a recording or a running app from one deck
kicker: Media example
:::

Notes:
This deck shows the slides for video and live demos. It builds offline. The YouTube and Vimeo slides become link cards until you build with --accept-network.

---
::: cards
id: what-is-new
title: What the import does
cards:
  - title: Read
    text: Pick a file and see a preview.
    image:
      src: images/import.png
      alt: A mock preview of rows from an imported file
  - title: Check
    text: Problems are listed before anything is saved.
    image:
      src: images/chart.png
      alt: A mock bar chart with four bars
  - title: Share
    text: Send the result as a link.
    image:
      src: images/share.png
      alt: A mock sharing symbol, a circle inside a circle
:::

Notes:
Cards can carry a picture above the heading. Keep the text short.

---
::: video
id: import-in-one-minute
title: The import in one minute
src: media/clip.mp4
poster: images/clip-poster.png
muted: true
loop: true
caption: A local file plays from the deck folder, no network needed
:::

Notes:
Press K to play or pause. Leaving the slide pauses it.

---
::: video
id: keynote-recording
title: The recording on YouTube
youtube: aaaaaaaaaaa
start: 120
end: 180
poster: images/clip-poster.png
caption: Plays only after a click, and only with --accept-network youtube
:::

Notes:
Without the flag this slide shows the poster and a link. With the flag, the page asks YouTube for nothing until you click play. The id here is only an example, so the player will say the video is unavailable.

---
::: video
id: team-introduction
title: The team introduction on Vimeo
vimeo: "100000000"
hash: 0123456789abcdef
poster: images/clip-poster.png
caption: Plays only after a click, and only with --accept-network vimeo
:::

Notes:
An unlisted Vimeo video needs its hash. The id here is only an example, so the player will say the video is unavailable.

---
::: demo
id: live-dashboard
title: Live dashboard
kicker: Step 3
url: http://localhost:5173
mode: embed
text: Import the sample file and watch the chart fill.
:::

Notes:
Start the app on port 5173 first. Build with --accept-network http://localhost:5173 to show it inside the deck. Press U to open it and U or Esc to come back to this slide.

---
::: demo
id: live-terminal
title: Live terminal
app: Terminal
text: Run the importer and read the summary line.
:::

Notes:
pnyx never starts a program. Switch with Cmd+Tab or Alt+Tab and come back the same way.

---
::: demo
id: follow-along
title: Follow along
url: https://example.org
text: Open the page on your phone and try it too.
qr: true
:::

Notes:
The QR code is for the audience. The button opens the page in a new window.

---
::: closing
id: thank-you
title: Thank you
text: Questions are welcome
:::

Notes:
Stop here.
