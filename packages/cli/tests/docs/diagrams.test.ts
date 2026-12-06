import { describe, expect, it } from 'vitest';
import { blockProblems, countNodes, extractMermaid } from '../../../../scripts/diagrams-lib.mjs';

const fence = (source: string): string => `\`\`\`mermaid\n${source}\n\`\`\``;

describe('extractMermaid', () => {
  it('finds a block with its lines and the paragraph after it', () => {
    const md = `# T\n\n${fence('flowchart TD\n  A --> B')}\n\nA and B are linked.\n\nMore.`;
    expect(extractMermaid(md)).toEqual([
      { source: 'flowchart TD\n  A --> B', line: 3, endLine: 6, after: 'A and B are linked.' },
    ]);
  });
  it('ignores other languages and blocks inside a longer fence', () => {
    const inner = fence('flowchart TD\n  A --> B');
    expect(extractMermaid('```ts\nx\n```\n')).toEqual([]);
    expect(extractMermaid(`\`\`\`\`md\n${inner}\n\`\`\`\`\n`)).toEqual([]);
  });
  it('accepts tilde fences and finds several blocks', () => {
    const md = `~~~mermaid\nflowchart LR\n  A --> B\n~~~\n\n${fence('stateDiagram-v2\n  [*] --> A')}\n`;
    expect(extractMermaid(md).map((b) => b.line)).toEqual([1, 6]);
  });
  it('gives no description when a heading, list or nothing follows', () => {
    expect(extractMermaid(`${fence('flowchart TD\n A-->B')}\n\n## Next\n`)[0]?.after).toBe('');
    expect(extractMermaid(`${fence('flowchart TD\n A-->B')}\n\n- item\n`)[0]?.after).toBe('');
    expect(extractMermaid(fence('flowchart TD\n A-->B'))[0]?.after).toBe('');
    expect(extractMermaid(`${fence('flowchart TD\n A-->B')}\nNo blank line.\n`)[0]?.after).toBe('');
  });
});

describe('countNodes', () => {
  it('counts distinct flowchart nodes and ignores labels and subgraphs', () => {
    const src =
      'flowchart TD\n  subgraph g [Group]\n    A["@pnyx/core"] -->|"uses it"| B[Two words]\n  end\n  B -.-> C\n  A --> C';
    expect(countNodes(src)).toBe(3);
  });
  it('counts sequence participants and state ids', () => {
    expect(countNodes('sequenceDiagram\n  participant A as One\n  A->>B: hi\n  B-->>A: ok')).toBe(
      2,
    );
    expect(countNodes('stateDiagram-v2\n  [*] --> idle\n  idle --> busy: go')).toBe(2);
  });
  it('returns 0 for an unknown kind', () => {
    expect(countNodes('pie\n  "a": 1')).toBe(0);
  });
});

describe('blockProblems', () => {
  const ok = { source: 'flowchart TD\n  A --> B', after: 'The diagram shows A and B.' };
  it('accepts a small diagram with a description', () => {
    expect(blockProblems(ok)).toEqual([]);
  });
  it('reports a missing or unfinished description', () => {
    expect(blockProblems({ ...ok, after: '' })).toHaveLength(1);
    expect(blockProblems({ ...ok, after: 'No full stop' })).toHaveLength(1);
  });
  it('reports a large source and too many nodes', () => {
    const many = `flowchart TD\n${Array.from({ length: 16 }, (_, i) => `  N${i} --> N${i + 1}`).join('\n')}`;
    expect(blockProblems({ ...ok, source: many }).some((p) => p.includes('nodes'))).toBe(true);
    expect(
      blockProblems({ ...ok, source: `flowchart TD\n${'  A --> B\n'.repeat(200)}` }).some((p) =>
        p.includes('characters'),
      ),
    ).toBe(true);
  });
  it('reports an empty diagram', () => {
    expect(blockProblems({ source: ' ', after: 'Text.' })).toContain('the diagram is empty');
  });
});
