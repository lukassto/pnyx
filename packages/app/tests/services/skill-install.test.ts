import { describe, expect, it } from 'vitest';
import { skillDir } from '../../src/clients/skill-dirs';
import { skillInstallService } from '../../src/services/skill-install';
import type { SkillInstallInput } from '../../src/services/skill-install';
import { memoryFs } from '../../src/testing';

const SOURCE = {
  'SKILL.md': '# pnyx skill\n',
  'reference/layouts.md': 'layouts\n',
  'reference/themes/a.md': 'theme a\n',
};
const input = (over: Partial<SkillInstallInput> = {}): SkillInstallInput => ({
  agent: 'claude-code',
  scope: 'user',
  force: false,
  dryRun: false,
  version: '0.2.0',
  ...over,
});

/** Every folder is in memory: a temporary home, a project and the skill that ships in the package. */
function setup(home: Record<string, string> = {}, project: Record<string, string> = {}) {
  const userHome = memoryFs(home, '/tmp/home');
  const fs = memoryFs(project, '/tmp/project');
  const skillSource = memoryFs(SOURCE, '/pkg/skills/pnyx');
  return { userHome, fs, skillSource };
}
const names = (fs: ReturnType<typeof memoryFs>): string[] => [...fs.files.keys()].sort();

describe('the skill folders of the clients', () => {
  it('come from the client table, one per scope', () => {
    expect(skillDir('claude-code', 'user')).toBe('.claude/skills');
    expect(skillDir('claude-code', 'project')).toBe('.claude/skills');
    expect(skillDir('codex', 'user')).toBe('.agents/skills');
    expect(skillDir('vscode', 'user')).toBeUndefined();
    expect(skillDir('vscode', 'project')).toBe('.github/skills');
    expect(skillDir('claude-desktop', 'user')).toBeUndefined();
  });
});

describe('pnyx skill install', () => {
  it('copies the skill into the user folder of the temporary home, and nowhere else', async () => {
    const deps = setup();
    const r = await skillInstallService(deps, input());
    expect(r.ok && r.value).toMatchObject({
      status: 'installed',
      path: '~/.claude/skills/pnyx',
      fileCount: 3,
      label: 'Claude Code',
    });
    expect(names(deps.userHome)).toEqual([
      '.claude/skills/pnyx/.pnyx-skill.json',
      '.claude/skills/pnyx/SKILL.md',
      '.claude/skills/pnyx/reference/layouts.md',
      '.claude/skills/pnyx/reference/themes/a.md',
    ]);
    expect(names(deps.fs)).toEqual([]);
    const record = JSON.parse(
      new TextDecoder().decode(deps.userHome.files.get('.claude/skills/pnyx/.pnyx-skill.json')),
    ) as { name: string; version: string; hash: string };
    expect(record).toMatchObject({ name: 'pnyx', version: '0.2.0' });
    expect(record.hash).toMatch(/^[0-9a-f]{16}$/);
  });
  it('copies into the project for the project scope, by the command name of the agent', async () => {
    const deps = setup();
    const r = await skillInstallService(deps, input({ agent: 'claude', scope: 'project' }));
    expect(r.ok && r.value.path).toBe('.claude/skills/pnyx');
    expect(names(deps.fs)).toContain('.claude/skills/pnyx/SKILL.md');
    expect(names(deps.userHome)).toEqual([]);
  });
  it('does nothing the second time, and updates a folder it installed', async () => {
    const deps = setup();
    await skillInstallService(deps, input());
    const again = await skillInstallService(deps, input());
    expect(again.ok && again.value.status).toBe('current');
    await deps.skillSource.writeText('reference/layouts.md', 'newer\n');
    await deps.skillSource.remove('reference/themes/a.md');
    const updated = await skillInstallService(deps, input({ version: '0.3.0' }));
    expect(updated.ok && updated.value.status).toBe('updated');
    expect(names(deps.userHome)).not.toContain('.claude/skills/pnyx/reference/themes/a.md');
    expect(
      new TextDecoder().decode(deps.userHome.files.get('.claude/skills/pnyx/reference/layouts.md')),
    ).toBe('newer\n');
  });
  it('refuses a folder pnyx did not install, or one that was edited, unless --force', async () => {
    const own = setup({ '.claude/skills/pnyx/SKILL.md': 'mine\n' });
    const refused = await skillInstallService(own, input());
    expect(!refused.ok && refused.error[0]?.code).toBe('E_SKILL_EXISTS');
    expect(names(own.userHome)).toEqual(['.claude/skills/pnyx/SKILL.md']);
    const forced = await skillInstallService(own, input({ force: true }));
    expect(forced.ok && forced.value.status).toBe('updated');

    const edited = setup();
    await skillInstallService(edited, input());
    await edited.userHome.writeText('.claude/skills/pnyx/SKILL.md', 'edited\n');
    const again = await skillInstallService(edited, input());
    expect(!again.ok && again.error[0]?.code).toBe('E_SKILL_EXISTS');
  });
  it('a dry run writes nothing', async () => {
    const deps = setup();
    const r = await skillInstallService(deps, input({ dryRun: true }));
    expect(r.ok && r.value.status).toBe('dry-run');
    expect(names(deps.userHome)).toEqual([]);
  });
  it('says what is wrong for a client without a folder, without a home or without the files', async () => {
    const deps = setup();
    const none = await skillInstallService(deps, input({ agent: 'vscode' }));
    expect(!none.ok && none.error[0]).toMatchObject({ code: 'E_SKILL_UNSUPPORTED' });
    expect(!none.ok && none.error[0]?.fix).toBe('Use --scope project.');
    const desktop = await skillInstallService(deps, input({ agent: 'claude-desktop' }));
    expect(!desktop.ok && desktop.error[0]?.code).toBe('E_CLI_USAGE_BAD_VALUE');
    const home = await skillInstallService({ ...deps, userHome: undefined }, input());
    expect(!home.ok && home.error[0]?.code).toBe('E_SKILL_UNSUPPORTED');
    const empty = await skillInstallService({ ...deps, skillSource: undefined }, input());
    expect(!empty.ok && empty.error[0]?.code).toBe('E_SKILL_SOURCE');
    const bare = await skillInstallService(
      { ...deps, skillSource: memoryFs({ 'x.md': 'x' }, '/pkg') },
      input(),
    );
    expect(!bare.ok && bare.error[0]?.code).toBe('E_SKILL_SOURCE');
    expect(names(deps.userHome)).toEqual([]);
  });
});
