// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { enMedia } from './en-media';

/** Strings of video and demo slides on the deck page and the speaker page. */
export const ruMedia: Record<keyof typeof enMedia, string> = {
  'key.demo': 'Открыть или закрыть демо этого слайда',
  'key.media': 'Воспроизвести или поставить на паузу видео этого слайда',
  'key.motion': 'Остановить или продолжить движение на слайдах',
  'toast.motionPaused': 'Движение остановлено. Shift+P продолжает его.',
  'toast.motionResumed': 'Движение продолжается',
  'media.openWindow': 'Открыть в окне',
  'toast.mediaOffline': 'Нет соединения. Используйте ссылку на слайде.',
  'toast.mediaFailed': 'Плеер не загрузился. Используйте ссылку на слайде.',
  'toast.mediaKeys':
    'Воспроизведение. Клавиши теперь у плеера: щёлкните у края слайда или нажмите K, чтобы вернуть их.',
  'toast.mediaDeckPage': 'Нажмите K на странице слайдов.',
  'media.back': 'Назад к слайдам',
  'media.demoOpen': 'Демо открыто',
  'media.demoOpenHint': 'Зрители видят демо. Клавиша U закроет его.',
  'toast.demoOpened': 'Демо открыто. U или Esc вернёт к слайду.',
  'toast.demoClosed': 'Снова на слайде',
  'toast.demoNone': 'У этого слайда нет демо.',
  'toast.demoWindow':
    'Демо открыто в новом окне. Если ничего не открылось, разрешите всплывающие окна для этой страницы.',
  'toast.mediaNone': 'У этого слайда нет видео.',
  'toast.mediaControls': 'Используйте элементы управления плеера.',
  'toast.mediaBlocked': 'Браузер заблокировал автовоспроизведение. Клавиша K запускает видео.',
  'toast.mediaFile':
    'Плееры других сайтов работают, только если колода отдаётся по http. Откройте ссылку или показывайте через pnyx present или pnyx dev.',
  'toast.mediaRefused': 'Этот адрес видео не разрешён на этой странице.',
};
