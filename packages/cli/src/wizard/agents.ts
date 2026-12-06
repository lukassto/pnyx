// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { CLI_DEFAULTS } from '../config/defaults';
import { wiz } from '../messages/wizard';
import type { WizardKey } from '../messages/wizard';

export interface AgentInfo {
  readonly id: string;
  readonly bin: string;
  readonly label: string;
  /** Flags before the prompt, or null when the syntax is not verified and the prompt is only printed. */
  readonly launchFlags: readonly string[] | null;
}

const LABELS: Record<string, WizardKey> = {
  'claude-code': 'agentLabelClaude',
  codex: 'agentLabelCodex',
  gemini: 'agentLabelGemini',
  hermes: 'agentLabelHermes',
  opencode: 'agentLabelOpencode',
};

interface Row {
  readonly id: string;
  readonly bin: string;
  readonly launch: readonly string[] | null;
}

export const AGENTS: readonly AgentInfo[] = (CLI_DEFAULTS.wizard.agents as readonly Row[]).map(
  (a) => ({
    id: a.id,
    bin: a.bin,
    label: wiz(LABELS[a.id] ?? 'agentLabelClaude'),
    launchFlags: a.launch,
  }),
);

/** An agent by id or by command name, so `--agent claude` and `--agent claude-code` both work. */
export const findAgent = (name: string): AgentInfo | undefined =>
  AGENTS.find((a) => a.id === name || a.bin === name);

/** The argv that starts the agent with the prompt as ONE argument, or null when only printing is safe. */
export function launchArgv(agent: AgentInfo, prompt: string): string[] | null {
  return agent.launchFlags === null ? null : [agent.bin, ...agent.launchFlags, prompt];
}
