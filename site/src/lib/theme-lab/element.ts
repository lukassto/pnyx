import { EXAMPLE_COLOUR } from '../../config/brand.ts';
import { copyText, notify } from '../toast.ts';
import { contrastWarnings } from './contrast.ts';
import { APPLY_COMMAND, THEME_FILE, themeYaml } from './export.ts';
import type { LiveDemoElement } from './frames.ts';
import { canUndo, createHistory, push, undo } from './history.ts';
import type { History } from './history.ts';
import { PAIRINGS } from './pairings.ts';
import * as S from './state.ts';
import { load, save } from './storage.ts';
import { buildTheme, colorError } from './theme.ts';
import { themeVars, varsCss } from './vars.ts';
import { paintControls, paintRadius, paintWarnings, showError } from './view.ts';

const liveId = (s: S.EditorState): string => `${s.base}-${s.aspect.replace(':', 'x')}`;

/** The theme editor. It owns the state, validates every value with the core and drives a live demo. */
export class ThemeLabElement extends HTMLElement {
  private history!: History<S.EditorState>;
  private demo: LiveDemoElement | null = null;
  private tab: 'yaml' | 'css' = 'yaml';
  /** Value while a picker or slider is being dragged; the history only gets the final value. */
  private draft: S.EditorState | null = null;

  connectedCallback(): void {
    const stored = (() => { try { return window.localStorage; } catch { return undefined; } })();
    this.history = createHistory(load(stored));
    this.demo = document.getElementById(this.dataset.target ?? '') as LiveDemoElement | null;
    this.fillFontSelect();
    this.addEventListener('click', (e) => { this.onClick(e); });
    this.addEventListener('input', (e) => { this.onInput(e); });
    this.addEventListener('change', (e) => { this.onChange(e); });
    void customElements.whenDefined('live-demo').then(() => { this.render(); });
  }

  private get state(): S.EditorState {
    return this.draft ?? this.history.present;
  }

  private fillFontSelect(): void {
    const select = this.querySelector<HTMLSelectElement>('[data-font]');
    if (!select) return;
    select.append(...PAIRINGS.map((p) => new Option(p.label, p.id)));
  }

  /** Previews without a history entry (dragging a picker), or commits with one. */
  private apply(next: S.EditorState, commit: boolean, message?: string): void {
    this.draft = commit ? null : next;
    if (commit) this.history = push(this.history, next);
    if (commit) {
      try { save(window.localStorage, next); } catch { /* storage blocked */ }
      if (message) notify(message);
    }
    this.render();
  }

  private render(): void {
    const s = this.state;
    const theme = buildTheme(s);
    paintControls(this, s, theme.colors);
    paintRadius(this, s.radius ?? Number.parseFloat(theme.radius.card));
    paintWarnings(this, contrastWarnings(theme.colors));
    this.toggleButton('undo', !canUndo(this.history));
    this.toggleButton('reset', !S.isModified(s));
    if (this.demo?.show) {
      this.demo.setRatio(s.aspect);
      this.demo.show(liveId(s));
      this.demo.setVars(S.isModified(s) ? themeVars(theme) : {});
    }
    const code = this.querySelector('[data-code]');
    if (code) code.textContent = this.tab === 'yaml' ? themeYaml(theme) : varsCss(themeVars(theme));
    for (const tab of this.querySelectorAll<HTMLElement>('[data-tab]')) tab.setAttribute('aria-pressed', String(tab.dataset.tab === this.tab));
  }

  private toggleButton(act: string, disabled: boolean): void {
    const button = this.querySelector<HTMLButtonElement>(`[data-act="${act}"]`);
    if (button) button.disabled = disabled;
  }

  private onClick(e: Event): void {
    const target = (e.target as HTMLElement).closest<HTMLElement>('[data-theme],[data-act],[data-tab]');
    if (!target) return;
    if (target.dataset.theme && S.isThemeId(target.dataset.theme)) {
      const label = target.getAttribute('title') ?? target.dataset.theme;
      this.apply(S.withBase(this.state, target.dataset.theme), true, `Theme: ${label}`); return;
    }
    if (target.dataset.tab === 'yaml' || target.dataset.tab === 'css') {
      this.tab = target.dataset.tab;
      this.render(); return;
    }
    this.onAction(target.dataset.act ?? '');
  }

  private onAction(act: string): void {
    const text = themeYaml(buildTheme(this.state));
    if (act === 'undo') {
      this.draft = null;
      this.history = undo(this.history);
      try { save(window.localStorage, this.state); } catch { /* storage blocked */ }
      notify('Undone');
      this.render();
    } else if (act === 'reset') this.apply(S.initialState(this.state.base), true, 'Reset to the built-in theme');
    else if (act === 'copy-yaml') void copyText(text, THEME_FILE);
    else if (act === 'copy-command') void copyText(APPLY_COMMAND, 'Command');
    else if (act === 'download') this.download(text);
  }

  private download(text: string): void {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/yaml' }));
    const link = Object.assign(document.createElement('a'), { href: url, download: THEME_FILE });
    link.click();
    URL.revokeObjectURL(url);
    notify(`${THEME_FILE} downloaded`);
  }

  private keyOf(e: Event): S.EditKey | undefined {
    const key = (e.target as HTMLElement).closest<HTMLElement>('[data-key]')?.dataset.key;
    return S.EDIT_KEYS.find((k) => k === key);
  }

  private onInput(e: Event): void {
    const t = e.target as HTMLInputElement;
    const key = this.keyOf(e);
    if (key && (t.matches('[data-text]') || t.matches('[data-picker]'))) {
      const error = colorError(this.state, key, t.value);
      showError(this, key, error);
      if (error === undefined) this.apply(S.withColor(this.state, key, t.value), false);
    } else if (t.matches('[data-radius]')) this.apply(S.withRadius(this.state, Number(t.value)), false);
  }

  private onChange(e: Event): void {
    const t = e.target as HTMLInputElement | HTMLSelectElement;
    const key = this.keyOf(e);
    if (key && !colorError(this.state, key, t.value)) this.apply(this.state, true);
    else if (key) notify(`Not a valid colour: ${t.value || 'empty'}. Use hex such as ${EXAMPLE_COLOUR}.`);
    else if (t.matches('[data-radius]')) this.apply(this.state, true, `Corner radius ${t.value}px`);
    else if (t.matches('[data-font]')) this.apply(S.withPairing(this.state, t.value || null), true, 'Font pairing changed');
    else if (t.matches('[data-aspect]') && S.isAspect(t.value)) this.apply(S.withAspect(this.state, t.value), true, `Aspect ratio ${t.value}`);
  }
}
