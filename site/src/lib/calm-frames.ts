/**
 * Chromium crashes the tab when the deck runtime starts a view transition inside an iframe. The
 * runtime falls back to an instant slide change when `startViewTransition` is missing, so an
 * embedded page gets that method hidden once it has loaded.
 */
export function calm(frame: HTMLIFrameElement): void {
  const doc = frame.contentDocument;
  if (doc) (doc as { startViewTransition?: unknown }).startViewTransition = undefined;
}

/** Applies `calm` to every marked iframe, now and after each load. */
export function calmAll(selector = 'iframe[data-calm]'): void {
  for (const frame of document.querySelectorAll<HTMLIFrameElement>(selector)) {
    frame.addEventListener('load', () => { calm(frame); });
    calm(frame);
  }
}
