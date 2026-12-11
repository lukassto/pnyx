// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { enMedia } from './en-media';

/** Strings of video and demo slides on the deck page and the speaker page. */
export const deMedia: Record<keyof typeof enMedia, string> = {
  'key.demo': 'Demo dieser Folie öffnen oder schließen',
  'key.media': 'Video dieser Folie abspielen oder anhalten',
  'key.motion': 'Bewegung der Folien anhalten oder fortsetzen',
  'toast.motionPaused': 'Bewegung angehalten. Umschalt+P setzt sie fort.',
  'toast.motionResumed': 'Bewegung läuft weiter',
  'media.openWindow': 'In Fenster öffnen',
  'toast.mediaOffline': 'Keine Verbindung. Nutze den Link auf der Folie.',
  'toast.mediaFailed': 'Der Player hat nicht geladen. Nutze den Link auf der Folie.',
  'toast.mediaKeys':
    'Läuft. Die Tasten gehen jetzt an den Player: Klicke an den Folienrand oder drücke K, um sie zurückzuholen.',
  'toast.mediaDeckPage': 'Drücke K auf der Foliensicht.',
  'media.back': 'Zurück zu den Folien',
  'media.demoOpen': 'Demo offen',
  'media.demoOpenHint': 'Das Publikum sieht die Demo. Taste U schließt sie.',
  'toast.demoOpened': 'Demo offen. U oder Esc geht zurück zur Folie.',
  'toast.demoClosed': 'Zurück bei der Folie',
  'toast.demoNone': 'Diese Folie hat keine Demo.',
  'toast.demoWindow':
    'Demo im neuen Fenster geöffnet. Falls nichts erschien, erlaube Pop-ups für diese Seite.',
  'toast.mediaNone': 'Diese Folie hat kein Video.',
  'toast.mediaControls': 'Nutze die Bedienelemente des Players.',
  'toast.mediaBlocked': 'Der Browser hat Autoplay blockiert. Taste K spielt ab.',
  'toast.mediaFile':
    'Player anderer Seiten brauchen ein Deck, das über http ausgeliefert wird. Nutze den Link oder präsentiere mit pnyx present oder pnyx dev.',
  'toast.mediaRefused': 'Diese Videoadresse ist auf dieser Seite nicht erlaubt.',
};
