// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { BuildEvent, Res, ServeInfo } from '@pnyx/app';
import { term as say } from '../messages/term';
import { ui } from '../messages/ui';
import { ANSI } from '../term/ansi';
import { header, keyHints, mark, table } from '../term/blocks';
import type { Paint, Status } from '../term/blocks';
import { clip } from '../term/style';
import { clockTime, elapsed } from '../term/text';
import type { Term } from '../term/term';
import type { Key } from '../wizard/types';

const INDENT = '  ';

/** What the screen needs besides the renderer. Absent keys: no key line, nothing reads stdin. */
export interface DevScreenDeps {
  readonly term: Term;
  /** `pnyx dev`, `pnyx serve` or `pnyx present`, and the deck or folder it serves. */
  readonly title: string;
  readonly detail: string;
  readonly open?: ((url: string) => Promise<Res<void>>) | undefined;
  readonly keys?: ((onKey: (k: Key) => void) => () => void) | undefined;
  readonly quit: () => void;
}

export interface DevScreen {
  announce(info: ServeInfo): void;
  report(text: string, bad: boolean): void;
  built(event: BuildEvent): void;
  close(): void;
}

/** The keys at the bottom of the screen. */
const keyLine = (p: Paint): string =>
  keyHints(p, [
    ['d', say('keyDeck')],
    ['p', say('keyPresenter')],
    ['l', say('keyFindings')],
    ['c', say('keyClear')],
    ['q', say('keyQuit')],
  ]);

/** The header, the links and the network warning. Links are never cut: the token opens the pages. */
function topLines(p: Paint, d: DevScreenDeps, info: ServeInfo): string[] {
  const { s } = p;
  const link = (url: string): string => s.mint(s.link(url, url));
  const rows: [string, string][] = [
    [say('labelDeck'), link(info.deckUrl)],
    [say('labelPresenter'), link(info.presenterUrl)],
    ...(info.clickerUrl === undefined
      ? []
      : ([[say('labelClicker'), link(info.clickerUrl)]] as [string, string][])),
  ];
  const links = table(
    { s, width: Number.POSITIVE_INFINITY },
    rows,
    `${INDENT}${s.mint(s.g.arrow)} `,
  );
  return [
    header(p, d.title, d.detail),
    '',
    ...links,
    ...(info.clickerUrl === undefined ? [] : ['', ...info.qr]),
    ...(info.lan ? ['', `${INDENT}${s.warn(s.g.warn)} ${ui('serveLanWarning')}`] : []),
    '',
  ];
}

/** `built in 412ms  ▲ 7 findings  l lists them`, or the error of a failed build. */
function buildText(p: Paint, e: BuildEvent, keys: boolean): string {
  const { s } = p;
  if (e.kind === 'failed') return `${say('devFailed')}  ${s.dim(e.error ?? '')}`;
  const key = e.kind === 'ready' ? 'devBuilt' : 'devRebuilt';
  const hint = keys ? s.dim(`  ${say('devFindingsHint')}`) : '';
  const count =
    e.findings.length === 0
      ? s.dim(say('devNoFindings'))
      : `${s.warn(s.g.warn)} ${say('devFindings', { count: e.findings.length })}${hint}`;
  return `${say(key, { ms: elapsed(e.ms) })}  ${count}`;
}

/**
 * The live screen of `dev`, `serve` and `present` on a terminal: a header, the links, one line per
 * build with its time and the number of findings, and the keys at the bottom. Findings are counted,
 * not printed, until `l` lists them. Without a terminal the commands print their plain lines instead.
 */
export function createDevScreen(d: DevScreenDeps): DevScreen {
  const { term } = d;
  const p = term.err;
  const { s } = p;
  let info: ServeInfo | undefined;
  let findings: readonly string[] = [];
  let stopKeys: (() => void) | undefined;
  const at = (): string => s.dim(clockTime(term.host.now()));
  const event = (status: Status, text: string): void => {
    term.activity.settle();
    term.activity.print([clip(`${INDENT}${at()}  ${mark(p, status)} ${text}`, p.width)]);
  };
  const footer = (): string => keyLine(p);
  const top = (): string[] => (info === undefined ? [] : topLines(p, d, info));
  const open = async (url: string, page: string): Promise<void> => {
    if (d.open === undefined) return;
    const done = await d.open(url);
    if (done.ok) event('info', say('devOpened', { page }));
    else event('warn', say('devOpenFailed', { page, detail: done.error[0]?.message ?? '' }));
  };
  const listFindings = (): void => {
    if (findings.length === 0) {
      event('ok', say('devNoFindings'));
      return;
    }
    term.activity.print(
      findings.map((f) => clip(`${INDENT}${s.warn(s.g.warn)} ${s.dim(f)}`, p.width, s.g.ellipsis)),
    );
  };
  const clear = (): void => {
    term.activity.footer('');
    term.host.stderr(ANSI.clearScreen);
    term.activity.print(top());
    if (stopKeys !== undefined) term.activity.footer(footer());
  };
  const onKey = (k: Key): void => {
    if ((k.ctrl === true && k.name === 'c') || k.name === 'q') d.quit();
    else if (info !== undefined && k.name === 'd') void open(info.deckUrl, say('pageDeck'));
    else if (info !== undefined && k.name === 'p')
      void open(info.presenterUrl, say('pagePresenter'));
    else if (k.name === 'l') listFindings();
    else if (k.name === 'c') clear();
  };
  return {
    announce(next) {
      info = next;
      term.activity.settle();
      term.activity.print(top());
      if (d.keys !== undefined && stopKeys === undefined) {
        stopKeys = d.keys(onKey);
        term.activity.footer(footer());
      }
    },
    report(text, bad) {
      event(bad ? 'warn' : 'info', text);
    },
    built(e) {
      findings = e.findings;
      event(e.kind === 'failed' ? 'fail' : 'ok', buildText(p, e, stopKeys !== undefined));
    },
    close() {
      stopKeys?.();
      stopKeys = undefined;
      term.activity.footer('');
    },
  };
}
