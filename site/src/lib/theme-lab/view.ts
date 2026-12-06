import type { ContrastWarning } from './contrast.ts';
import { EDIT_KEYS } from './state.ts';
import type { EditKey, EditorState } from './state.ts';

const HEX6 = /^#[0-9a-f]{6}$/i;

/** Writes the editor state into the controls. A field being typed in is left alone. */
export function paintControls(root: HTMLElement, state: EditorState, colors: Record<EditKey, string>): void {
  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-theme]'))
    button.setAttribute('aria-pressed', String(button.dataset.theme === state.base));
  for (const key of EDIT_KEYS) {
    const row = root.querySelector<HTMLElement>(`[data-key="${key}"]`);
    const text = row?.querySelector<HTMLInputElement>('[data-text]');
    const picker = row?.querySelector<HTMLInputElement>('[data-picker]');
    if (!row || !text || !picker) continue;
    if (document.activeElement !== text) text.value = colors[key];
    if (HEX6.test(colors[key])) picker.value = colors[key].toLowerCase();
    row.dataset.edited = String(state.colors[key] !== undefined);
  }
  const font = root.querySelector<HTMLSelectElement>('[data-font]');
  if (font) font.value = state.pairing ?? '';
  const aspect = root.querySelector<HTMLSelectElement>('[data-aspect]');
  if (aspect) aspect.value = state.aspect;
}

export function paintRadius(root: HTMLElement, radius: number): void {
  const range = root.querySelector<HTMLInputElement>('[data-radius]');
  if (range && document.activeElement !== range) range.value = String(radius);
  const out = root.querySelector('[data-radius-out]');
  if (out) out.textContent = `${radius}px`;
}

export function paintWarnings(root: HTMLElement, warnings: readonly ContrastWarning[]): void {
  const list = root.querySelector('[data-warnings]');
  if (!list) return;
  list.replaceChildren(
    ...warnings.map((w) => Object.assign(document.createElement('li'), { textContent: `Low contrast, ${w.text}` })),
  );
  list.toggleAttribute('hidden', warnings.length === 0);
}

export function showError(root: HTMLElement, key: EditKey, message: string | undefined): void {
  const row = root.querySelector<HTMLElement>(`[data-key="${key}"]`);
  const error = row?.querySelector<HTMLElement>('[data-error]');
  const text = row?.querySelector<HTMLInputElement>('[data-text]');
  if (!row || !error || !text) return;
  error.textContent = message ?? '';
  error.toggleAttribute('hidden', message === undefined);
  text.setAttribute('aria-invalid', String(message !== undefined));
}
