import { describe, expect, it } from 'vitest';
import { agentsHandoffSection, agentsMarkdown, handoffPrompt } from '../../src/templates/agents-md';

describe('agents template', () => {
  it('names the deck and the files of the project', () => {
    const text = agentsMarkdown('My talk');
    expect(text).toContain('"My talk"');
    expect(text).toContain('`deck.md`');
  });

  it('ends with one first message that the handoff section quotes', () => {
    expect(agentsHandoffSection()).toContain(`> ${handoffPrompt()}`);
    expect(agentsHandoffSection()).toContain('brief.request');
  });
});
