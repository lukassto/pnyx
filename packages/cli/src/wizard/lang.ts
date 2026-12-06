// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Scripts that name a language on their own, and the minimum run of letters that counts. */
const SCRIPTS: readonly { lang: string; re: RegExp }[] = [
  { lang: 'ru', re: /[Ѐ-ӿ]{3}/ },
  { lang: 'ja', re: /[぀-ヿ]/ },
  { lang: 'zh', re: /[一-鿿]{2}/ },
  { lang: 'ar', re: /[؀-ۿ]{3}/ },
];
const DE_WORDS = /\b(und|der|die|das|nicht|für|über|mit|ein|eine|ist|wir|vortrag|folien)\b/g;
const EN_WORDS = /\b(the|and|for|with|about|that|this|our|talk|slides|minutes)\b/g;
const UMLAUT = /[äöüß]/;
const TAG = /^[a-z]{2}$/;
const FALLBACK = 'en';

/**
 * A guess at the language of the talk from what the person typed: first the script, then a few
 * German and English words, else the LANG variable. The agent may correct it later.
 */
export function detectLang(text: string, env: (name: string) => string | undefined): string {
  const t = text.toLowerCase();
  for (const { lang, re } of SCRIPTS) if (re.test(t)) return lang;
  // A single German word is too weak a signal, English wins ties, so short mixed text stays English.
  const de = (t.match(DE_WORDS) ?? []).length + (UMLAUT.test(t) ? 1 : 0);
  const en = (t.match(EN_WORDS) ?? []).length;
  if (de >= 2 && de > en) return 'de';
  if (en >= 1 && en >= de) return FALLBACK;
  // Text too short to judge falls back to the terminal locale.
  const tag = (env('LC_ALL') ?? env('LANG') ?? '').slice(0, 2).toLowerCase();
  return TAG.test(tag) ? tag : FALLBACK;
}
