---
schemaVersion: 1
title: Einführung in pnyx
lang: de
duration: 8
theme: warm-editorial
brand:
  name: pnyx
  footer: Einführung in pnyx
---

::: title
id: einfuehrung-in-pnyx
title: Einführung in **pnyx**
subtitle: Eine Präsentation als Textdatei schreiben und halten
kicker: Erste Schritte
author: Das pnyx-Team
timing: 40
:::

Notes:
Willkommen. In acht Minuten sehen Sie, wie aus einer Textdatei eine Präsentation mit Vortragsansicht wird.

---

::: agenda
id: worum-es-geht
title: Worum es geht
items:
  - Warum Text
  - Die Datei deck.md
  - Vom Entwurf zum Vortrag
  - Eine Vorlage als Code
timing: 40
:::

Notes:
Vier kurze Teile. Der Ablauf vom Entwurf zum Vortrag ist der wichtigste.

---

::: statement
id: text-statt-binaerdatei
text: Eine Präsentation, die man *vergleichen* und prüfen kann, ist eine Präsentation, der man vertraut.
timing: 60
:::

Notes:
Folien in Binärdateien lassen sich kaum prüfen. Text schon. Das gilt für Menschen und für Agenten, die Folien schreiben.

---

::: cards
id: drei-ideen
title: Drei Ideen
cards:
  - title: Eine Datei
    text: Folien und Sprechernotizen stehen gemeinsam in deck.md.
    tone: accent
  - title: Geprüft
    text: Jedes Feld wird geprüft, Fehler nennen Folie und Zeile.
    tone: good
  - title: Sicher
    text: Text wird maskiert, Links sind auf sichere Ziele beschränkt.
timing: 110
:::

Notes:
Jede der drei Ideen beantwortet ein Problem, das man von anderen Werkzeugen kennt. Die Notizen bleiben bei ihrer Folie und gehen nicht verloren.

---

::: steps
id: vom-entwurf-zum-vortrag
title: Vom Entwurf zum Vortrag
steps:
  - title: Schreiben
    text: deck.md anlegen und füllen
  - title: Prüfen
    text: Fehler und Warnungen beheben
  - title: Bauen
    text: Das HTML-Deck erzeugen
  - title: Vortragen
    text: Die Sprecherseite öffnen
loop: true
timing: 100
:::

Notes:
Der Kreislauf wiederholt sich, bis der Vortrag sitzt. Auf der Sprecherseite sehen Sie Notizen, nächste Folie und Zeitplan.

---

::: code
id: eine-folie
title: Eine Folie als Text
language: markdown
code: |
  ::: statement
  text: Fasse dich kurz.
  :::

  Notes:
  Den Rest sagst du laut.
caption: Ein Folienblock mit seinen Sprechernotizen
timing: 80
:::

Notes:
So sieht eine Folie aus: ein Block mit Feldern, danach die Notizen. Die Sprache der Oberfläche folgt dem Feld lang in der Kopfzeile.

---

::: stat
id: vierzehn-folientypen
value: "16"
label: Folientypen mit festen Grenzen
timing: 30
:::

Notes:
Die Grenzen sorgen dafür, dass keine Folie überläuft.

---

::: closing
id: vielen-dank
title: Vielen Dank
text: Fragen sind willkommen
timing: 20
:::

Notes:
Lassen Sie diese Folie während der Fragerunde stehen.
