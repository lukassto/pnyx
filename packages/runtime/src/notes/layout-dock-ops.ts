// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { type Zone, movePanel } from '../logic/dock';
import { type Mode, PRESETS, isMode } from '../logic/layout';
import { MEMORY_ID, baseTree, otherMode, readMemory, readTree } from '../logic/layout-model';
import type { LayoutTree, PanelId } from '../logic/layout-tree';
import type { SettingId } from '../logic/settings';
import type { Ctx } from './ctx';
import type { Saved } from './settings-reset';

/** How long the switch of modes is marked for its fade. */
const SWITCH_MS = 260;

/** What the layout control shares with the docking actions. */
export interface LayoutCore {
  snapshot(): Saved;
  put(values: Readonly<Record<string, string | null>>): void;
  announce(text: string, before: Saved): void;
}

/** The docking actions: move a panel, keep a tree, the two modes and the presenter's own layout. */
export interface DockOps {
  move(panel: PanelId, target: PanelId | null, zone: Zone): boolean;
  /** Keep a tree made by a splitter. The arrangement keeps its name, so a mode stays that mode. */
  setTree(tree: LayoutTree, before: Saved, text: string): void;
  mode(mode: Mode): void;
  toggleMode(): void;
  saveMine(): void;
  useMine(): void;
}

/** The docking actions over the layout settings. Every change toasts and offers undo. */
export function dockOps(ctx: Ctx, core: LayoutCore): DockOps {
  const { t, settings, toast, hints } = ctx;
  const get = (id: SettingId): string => String(settings.get(id));
  const json = (tree: LayoutTree): string => JSON.stringify(tree);
  const name = (p: PanelId): string => t(`dock.panel.${p}`);

  const mode: DockOps['mode'] = (target) => {
    const before = core.snapshot();
    const now = get('layout');
    // The mode that is left keeps where its splitters were and how large the notes were.
    if (isMode(now))
      settings.write(
        MEMORY_ID[now],
        JSON.stringify({ tree: baseTree(get), font: settings.get('font') }),
        true,
      );
    const memory = readMemory(get(MEMORY_ID[target]));
    // A short fade marks the switch; the stylesheet drops it when motion is off.
    ctx.layout.root.setAttribute('data-pnx-switching', '');
    ctx.env.clock.after(SWITCH_MS, () => ctx.layout.root.removeAttribute('data-pnx-switching'));
    core.put({
      layout: target,
      ...PRESETS[target],
      dock: memory === null ? null : json(memory.tree),
      ...(memory === null ? {} : { font: String(memory.font) }),
    });
    const text = t('toast.mode', { name: t(`set.layout.${target}`) });
    // The first switch teaches the key; later ones only name the mode.
    if (hints.seen('modeKey')) core.announce(text, before);
    else {
      hints.mark('modeKey');
      core.announce(`${text}. ${t('toast.modeKey')}`, before);
    }
  };

  return {
    move: (panel, target, zone) => {
      const tree = movePanel(baseTree(get), panel, target, zone);
      if (tree === null) return false;
      const before = core.snapshot();
      core.put({ dock: json(tree), layout: 'custom' });
      core.announce(t('toast.moved', { panel: name(panel) }), before);
      return true;
    },
    setTree: (tree, before, text) => {
      core.put({ dock: json(tree) });
      core.announce(text, before);
    },
    mode,
    toggleMode: () => mode(otherMode(get('layout'))),
    saveMine: () => {
      settings.write('myLayout', json(baseTree(get)));
      toast.show(t('toast.mineSaved'));
    },
    useMine: () => {
      const mine = readTree(get('myLayout'));
      if (mine === null) return void toast.show(t('toast.mineNone'));
      const before = core.snapshot();
      core.put({ dock: json(mine), layout: 'custom' });
      core.announce(t('toast.mineUsed'), before);
    },
  };
}
