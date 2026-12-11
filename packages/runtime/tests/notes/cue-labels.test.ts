// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { labelCues } from '../../src/notes/cue-labels';
import { setSafeHtml } from '../../src/dom/safe-html';
import { uiMessages } from '../../src/messages';

const en = uiMessages('en');
const t = (key: string): string => (en as Record<string, string>)[key] ?? key;

describe('cue labels', () => {
  it('puts the word of the interface language before the argument', () => {
    const root = document.createElement('div');
    setSafeHtml(
      document,
      root,
      '<p class="pnx-cue pnx-cue-point"><span class="pnx-cue-label">2</span><span class="pnx-cue-text">x</span></p>' +
        '<p class="pnx-cue pnx-cue-do"><span class="pnx-cue-label"></span></p>' +
        '<p>Plain</p>',
    );
    labelCues({ t }, root);
    const labels = [...root.querySelectorAll('.pnx-cue-label')].map((el) => el.textContent);
    expect(labels).toEqual(['Point 2', 'Do']);
  });

  it('keeps the cue classes and drops any other attribute or element in the safe copy', () => {
    const root = document.createElement('div');
    setSafeHtml(
      document,
      root,
      '<p class="pnx-cue pnx-cue-ask" onclick="x()"><script>x</script><span class="pnx-cue-label"></span></p>',
    );
    expect(root.querySelector('p')?.getAttribute('onclick')).toBeNull();
    expect(root.querySelector('script')).toBeNull();
    expect(root.querySelector('.pnx-cue-ask')).not.toBeNull();
  });
});
