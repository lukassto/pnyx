import { describe, expect, it } from 'vitest';
import { problem, sortProblems } from '../src/errors';
import { join } from '../src/paths';
import { formatProblem, runTool } from '../src/server/result';
import { MCP_DEFAULTS } from '../src/config/defaults';
import { defineTool, done } from '../src/tools/types';
import { z } from 'zod';
import { createFake } from './helpers/fake-services';

describe('join', () => {
  it('normalizes separators, dots and parents', () => {
    expect(join('a/', './b', '../c', '')).toBe('a/c');
    expect(join('.', 'x')).toBe('x');
  });
});

describe('problems', () => {
  it('sorts by slide, path, code and message, whatever the input order', () => {
    const a = { ...problem('E_MCP_INTERNAL', { detail: 'b' }), slide: 2, path: 'z' };
    const b = { ...problem('E_MCP_INTERNAL', { detail: 'a' }), slide: 1, path: 'z' };
    const c = { ...problem('E_MCP_INTERNAL', { detail: 'c' }), path: 'a' };
    expect(sortProblems([a, b, c]).map((p) => p.message)).toEqual(
      sortProblems([c, a, b]).map((p) => p.message),
    );
    expect(sortProblems([a, b, c])[0]).toBe(c);
  });

  it('formats code first, then place, then fix', () => {
    const text = formatProblem({
      ...problem('E_MCP_UNKNOWN_SLIDE', { id: 'x', known: 'a' }),
      slide: 3,
      path: 'title',
    });
    expect(text.split('\n')).toEqual([
      '[E_MCP_UNKNOWN_SLIDE] The deck has no slide with the id "x".',
      '  at slide 3, title',
      '  fix: Call deck_get for the ids. Valid ids: a.',
    ]);
  });
});

describe('result size', () => {
  it('cuts a text result at the cap and says so, while the data stays whole', async () => {
    const big = defineTool({
      name: 'big',
      title: 'big',
      description: 'big',
      inputSchema: z.object({}),
      outputSchema: z.object({ n: z.number() }),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
      run: () =>
        Promise.resolve(done({ n: 1 }, 'x'.repeat(MCP_DEFAULTS.limits.maxResultChars + 10))),
    });
    const ctx = {
      services: createFake().services,
      options: { version: '1', maxTrust: 'strict' as const },
    };
    const result = await runTool(big, ctx, {});
    const text = (result.content[0] as { text: string }).text;
    expect(text.length).toBeLessThan(MCP_DEFAULTS.limits.maxResultChars + 200);
    expect(text).toContain('[E_MCP_RESULT_CUT]');
    expect(result.structuredContent).toEqual({ n: 1 });
  });
});
