import { describe, expect, it } from 'vitest';
import { runCli } from '../helpers/host';

const deck = (...slides: string[]) =>
  `---\ntitle: D\nlang: en\n---\n\n${slides.map((s, i) => `::: statement\nid: s${i}\ntext: ${s}\n:::\n`).join('\n---\n\n')}`;

describe('diff command', () => {
  const files = { 'a.md': deck('one', 'two'), 'b.md': deck('one', 'changed', 'three') };
  it('prints plain lines in a terminal-less run', async () => {
    const r = await runCli(['diff', 'a.md', 'b.md'], { files });
    expect(r.code).toBe(0);
    expect(r.out).not.toContain('\u001b');
    expect(r.out).toContain('+ slide s2');
    expect(r.out).toContain('* slide s1');
    expect(r.out).toContain('text: two -> changed');
    expect(r.out).toContain('1 added, 0 removed, 0 moved, 1 changed, 0 meta changes.');
  });
  it('says so when there is no difference and gives JSON on request', async () => {
    const same = await runCli(['diff', 'a.md', 'a.md'], { files });
    expect(same.out).toContain('same slides');
    const json = await runCli(['diff', 'a.md', 'b.md', '--json'], { files });
    const data = (JSON.parse(json.out) as { data: Record<string, unknown> }).data;
    expect(data).toMatchObject({ a: 'a.md', b: 'b.md', visual: null });
    expect((data.added as unknown[]).length).toBe(1);
  });
  it('needs both decks', async () => {
    const r = await runCli(['diff', 'a.md'], { files });
    expect(r.code).toBe(2);
  });
});
