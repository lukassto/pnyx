// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Text that render itself puts on a page, by language. Everything else comes from the deck. */
const EN = {
  qrLabel: 'QR code for {url}',
  versus: 'vs',
  loopLabel: 'The steps repeat',
  agenda: 'Agenda',
  madeWith: 'Made with pnyx',
  chartBar: 'Bar chart',
  chartLine: 'Line chart',
  chartDonut: 'Donut chart',
  chartHighest: 'Highest: {label} ({value}).',
  chartTotal: 'Total',
  diagram: 'Diagram',
  diagramMissing: 'Diagram not drawn. Build with Playwright and Mermaid installed.',
  videoOpen: 'Open on {provider}',
  videoPlay: 'Play video',
  videoNeedsNetwork: 'Needs a network connection',
  videoLabel: 'Video',
  videoPlayer: 'Video player',
  demoOpen: 'Open demo',
  demoSwitch: 'Switch to {app}',
  demoHint: 'Press U',
  demoLabel: 'Live demo',
  codeLine: 'line {n}',
  codeLines: 'lines {list}',
  codeRange: '{from} to {to}',
} as const;

export type RenderMessageKey = keyof typeof EN;

const RENDER_MESSAGES: Readonly<Record<string, Readonly<Record<RenderMessageKey, string>>>> = {
  en: EN,
  de: {
    qrLabel: 'QR-Code für {url}',
    versus: 'vs',
    loopLabel: 'Die Schritte wiederholen sich',
    agenda: 'Agenda',
    madeWith: 'Erstellt mit pnyx',
    chartBar: 'Balkendiagramm',
    chartLine: 'Liniendiagramm',
    chartDonut: 'Ringdiagramm',
    chartHighest: 'Höchster Wert: {label} ({value}).',
    chartTotal: 'Summe',
    diagram: 'Diagramm',
    diagramMissing: 'Diagramm nicht gezeichnet. Mit installiertem Playwright und Mermaid bauen.',
    videoOpen: 'Auf {provider} öffnen',
    videoPlay: 'Video abspielen',
    videoNeedsNetwork: 'Braucht eine Netzwerkverbindung',
    videoLabel: 'Video',
    videoPlayer: 'Videoplayer',
    demoOpen: 'Demo öffnen',
    demoSwitch: 'Wechseln zu {app}',
    demoHint: 'Taste U drücken',
    demoLabel: 'Live-Demo',
    codeLine: 'Zeile {n}',
    codeLines: 'Zeilen {list}',
    codeRange: '{from} bis {to}',
  },
  ru: {
    qrLabel: 'QR-код для {url}',
    versus: 'vs',
    loopLabel: 'Шаги повторяются',
    agenda: 'План',
    madeWith: 'Сделано в pnyx',
    chartBar: 'Столбчатая диаграмма',
    chartLine: 'Линейный график',
    chartDonut: 'Кольцевая диаграмма',
    chartHighest: 'Наибольшее значение: {label} ({value}).',
    chartTotal: 'Итого',
    diagram: 'Диаграмма',
    diagramMissing:
      'Диаграмма не нарисована. Соберите колоду с установленными Playwright и Mermaid.',
    videoOpen: 'Открыть на {provider}',
    videoPlay: 'Воспроизвести видео',
    videoNeedsNetwork: 'Нужно подключение к сети',
    videoLabel: 'Видео',
    videoPlayer: 'Видеоплеер',
    demoOpen: 'Открыть демо',
    demoSwitch: 'Перейти в {app}',
    demoHint: 'Нажмите U',
    demoLabel: 'Живое демо',
    codeLine: 'строка {n}',
    codeLines: 'строки {list}',
    codeRange: 'с {from} по {to}',
  },
};

/** Looks up a message by language tag such as `de` or `ru-RU`, falling back to English. */
export function message(
  lang: string,
  key: RenderMessageKey,
  params: Readonly<Record<string, string>> = {},
): string {
  const table = RENDER_MESSAGES[lang.split('-')[0] ?? 'en'] ?? EN;
  return table[key].replace(/\{(\w+)\}/g, (whole, name: string) => params[name] ?? whole);
}
