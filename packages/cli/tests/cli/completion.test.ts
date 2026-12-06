import { describe, expect, it } from 'vitest';
import { completionScript } from '../../src/commands/completion';

describe('completion', () => {
  it('covers every command in all three shells and refuses others', () => {
    for (const shell of ['bash', 'zsh', 'fish']) {
      const r = completionScript(shell);
      expect(r.ok, shell).toBe(true);
      const text = r.ok ? r.value : '';
      for (const word of ['build', 'doctor', 'migrate', 'no-watermark', 'completion'])
        expect(text, `${shell} ${word}`).toContain(word);
    }
    const bad = completionScript('powershell');
    expect(!bad.ok && bad.error[0]?.code).toBe('E_CLI_SHELL_UNKNOWN');
  });
  it('offers the browsers and profile modes of present in every shell', () => {
    for (const shell of ['bash', 'zsh', 'fish']) {
      const r = completionScript(shell);
      const text = r.ok ? r.value : '';
      for (const word of ['present', 'firefox', 'safari', 'temp none', 'no-speaker'])
        expect(text, `${shell} ${word}`).toContain(word);
    }
  });
  it('is the same text every time', () => {
    expect(completionScript('zsh')).toEqual(completionScript('zsh'));
  });
});
