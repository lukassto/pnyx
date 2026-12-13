import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import { afterAll, describe, expect, it } from 'vitest';
import { connect, textOf } from '../helpers/client';
import type { Connected } from '../helpers/client';
import { realWorkspace } from '../helpers/real-services';

const page = readFileSync(
  resolve(import.meta.dirname, '../../../../docs/tutorials/with-an-agent.md'),
  'utf8',
);

interface Step {
  readonly tool: string;
  readonly args: Record<string, unknown>;
}

/** `<!-- tool: name -->` followed by a json fence is one tool call, in page order. */
function steps(text: string): Step[] {
  return [...text.matchAll(/<!-- tool: (\w+) -->\n```json\n([\s\S]*?)\n```/g)].map((m) => ({
    tool: m[1] ?? '',
    args: JSON.parse(m[2] ?? '{}') as Record<string, unknown>,
  }));
}

let session: Connected | undefined;
afterAll(async () => {
  await session?.close();
});

describe('with-an-agent tutorial', () => {
  it('sends every tool call of the page to the server, in order', async () => {
    const ws = await realWorkspace();
    session = await connect(ws.services);
    const list = steps(page);
    expect(list.map((s) => s.tool)).toEqual([
      'deck_new',
      'deck_catalog',
      'deck_get',
      'deck_apply',
      'deck_apply',
      'deck_validate',
      'deck_render',
      'deck_render',
      'deck_apply',
      'deck_apply',
      'deck_render',
      'deck_build',
    ]);
    for (const step of list) {
      // The build gate measures the deck at five windows, which a loaded CI runner cannot finish
      // inside the request timeout next to the other browser tests. The lint has its own tests.
      const args = step.tool === 'deck_build' ? { ...step.args, noLint: true } : step.args;
      const result = await session.client.callTool({ name: step.tool, arguments: args });
      if (
        step.tool === 'deck_render' &&
        result.isError &&
        textOf(result).includes('E_MCP_NO_BROWSER')
      ) {
        continue; // Chromium is optional, the tutorial then runs without images
      }
      expect(result.isError, `${step.tool}: ${textOf(result)}`).toBeFalsy();
      if (step.tool === 'deck_render') {
        const images = (result.content as { type: string }[]).filter((c) => c.type === 'image');
        expect(images.length).toBeGreaterThan(0);
      }
    }
    const deck = await readFile(join(ws.root, 'design-notes/deck.md'), 'utf8');
    expect(deck).toContain('theme: cyan-mint');
    expect(deck).toContain('duration: 5');
    const shown =
      /<!-- test: deck-contains -->\n```markdown\n([\s\S]*?)\n```/.exec(page)?.[1] ?? '';
    expect(shown).not.toBe('');
    const firstNotesLine = shown.split('\n')[1] ?? '';
    expect(deck).toContain(firstNotesLine);
    expect(existsSync(join(ws.root, 'design-notes/dist/index.html'))).toBe(true);
    expect(existsSync(join(ws.root, 'design-notes/dist/notes.html'))).toBe(true);
  }, 120_000);

  it('shows that a theme change without the flag is refused', async () => {
    const ws = await realWorkspace();
    const s = await connect(ws.services);
    await s.client.callTool({ name: 'deck_new', arguments: { dir: 'd', theme: 'clean-light' } });
    const refused = await s.client.callTool({
      name: 'deck_apply',
      arguments: { deck: 'd', operations: [{ op: 'setTheme', theme: 'warm-editorial' }] },
    });
    expect(refused.isError).toBe(true);
    expect(textOf(refused)).toContain('E_MCP_THEME_GUARD');
    await s.close();
  });
});
