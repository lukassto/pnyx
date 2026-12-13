// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { $, $$, boot, drop, en, useNotesPage } from '../helpers/presenter-page';
import { key, notesMarkup } from '../helpers/page';

const toast = (): string => $$('.pnx-ui-toast > span').at(-1)?.textContent ?? '';

const CUES =
  '<p>Say hello</p>' +
  '<p class="pnx-cue pnx-cue-do"><span class="pnx-cue-label"></span><span class="pnx-cue-text">Start the demo</span></p>' +
  '<p class="pnx-cue pnx-cue-point"><span class="pnx-cue-label">3</span><span class="pnx-cue-text">The chart</span></p>' +
  '<p class="pnx-cue pnx-cue-time"><span class="pnx-cue-label">2m</span><span class="pnx-cue-text">Check the clock</span></p>' +
  '<p class="pnx-cue pnx-cue-pause"><span class="pnx-cue-label">5s</span></p>';

/** The notes page markup with cue paragraphs in the notes of the first slide. */
function cueMarkup(): string {
  const m = notesMarkup();
  const open = '<script type="application/json" id="pnx-data">';
  const at = m.indexOf(open) + open.length;
  const end = m.indexOf('</script>', at);
  const data = JSON.parse(m.slice(at, end)) as { slides: { notesHtml: string }[] };
  data.slides[0]!.notesHtml = CUES;
  return m.slice(0, at) + JSON.stringify(data) + m.slice(end);
}

const click = (el: Element | null): void => {
  (el as HTMLElement).click();
};
const menuItem = (text: string): HTMLElement | undefined =>
  $$('.pnx-ui-menu button').find((b) => b.textContent.includes(text));

describe('the notes cue cards', () => {
  useNotesPage();

  it('turns cue lines into cards with their own colour, icon and label', () => {
    boot(cueMarkup());
    const cards = $$('.pnx-ui-cue-card');
    expect(cards.map((c) => c.dataset.cue)).toEqual(['do', 'point', 'time', 'pause']);
    expect(cards.every((c) => c.style.getPropertyValue('--cc-h') !== '')).toBe(true);
    expect(cards.every((c) => c.querySelector('.lab svg') !== null)).toBe(true);
    const args = cards.map((c) => c.querySelector('.lab b')?.textContent ?? '');
    expect(args).toEqual(['', '3', '2m', '5s']);
    expect(cards[3]!.classList.contains('nt')).toBe(true);
    expect($('.pnx-ui-notes-body p').textContent).toBe('Say hello');
  });

  it('shows the time of a [time] cue in the slide chip', () => {
    boot(cueMarkup());
    expect($('.pnx-ui-slide-b').textContent).toContain('02:00');
  });
});

describe('the notes text size', () => {
  useNotesPage();

  it('steps with A- and A+, and resets with the zero key and a toast', () => {
    boot();
    const val = (): string => $('.pnx-ui-fsz .fv').textContent;
    expect(val()).toBe('22');
    click($('[data-act=fontup]'));
    click($('[data-act=fontup]'));
    expect(val()).toBe('26');
    click($('[data-act=fontdown]'));
    expect(val()).toBe('24');
    key('0');
    expect(val()).toBe('22');
    expect(toast()).toBe(en['ui.notes.sizeReset']);
    click($('[data-act=fontup]'));
    click($('[data-act=fontreset]'));
    expect(val()).toBe('22');
  });
});

describe('the floating toolbar', () => {
  useNotesPage();

  it('shows the colour of the pointer and of the marker, and none for the eraser', () => {
    boot();
    const sw = $('.pnx-ui-dockswatch');
    expect(sw.style.visibility).toBe('');
    key('e');
    expect(sw.style.visibility).toBe('hidden');
    key('m');
    expect(sw.style.visibility).toBe('');
    expect((sw.firstElementChild as HTMLElement).style.background).toContain('mark');
  });

  it('opens the pointer tones from the swatch and keeps the choice', () => {
    boot();
    click($('.pnx-ui-dockswatch'));
    const tones = $$('.pnx-ui-swpop .pnx-ui-swatch');
    expect(tones).toHaveLength(4);
    click(tones[2]!);
    expect(($('.pnx-ui-dockswatch').firstElementChild as HTMLElement).style.background).toContain(
      'magenta',
    );
  });

  it('pins the screen buttons from the more menu and shows them in the toolbar', () => {
    boot();
    const buttons = (): number => $$('.pnx-ui-dock .pnx-ui-dg:nth-child(4) .pnx-ui-tool').length;
    expect(buttons()).toBe(1);
    click($$('.pnx-ui-dock .pnx-ui-dg:nth-child(4) .pnx-ui-tool').at(-1)!);
    const pin = $$('.pnx-ui-menu button').filter((b) =>
      b.textContent.includes(en['ui.tools.black']),
    );
    click(pin[1]!);
    expect(toast()).toBe(en['ui.tools.pinned'].replace('{name}', en['ui.tools.black']));
    expect(buttons()).toBe(2);
  });

  it('moves to the left from the more menu with a toast', () => {
    boot();
    click($$('.pnx-ui-dock .pnx-ui-dg:nth-child(4) .pnx-ui-tool').at(-1)!);
    click(menuItem(en['ui.tools.moveTo.left']) ?? null);
    expect($('.pnx-ui-dock').dataset.pos).toBe('left');
    expect(toast()).toBe(en['ui.tools.moved'].replace('{side}', en['ui.side.left']));
  });

  it('opens the clear menu from the chevron and clears marks only', () => {
    boot();
    key('m');
    drop(300, 200);
    expect($$('.pnx-ui-slist.marks .pnx-mrow')).toHaveLength(1);
    click($('.pnx-ui-split button:last-child'));
    expect(menuItem(en['ui.tools.drawingsOnly'])).toBeDefined();
    click(menuItem(en['ui.tools.marksOnly']) ?? null);
    expect($$('.pnx-ui-slist.marks .pnx-mrow')).toHaveLength(0);
  });
});

describe('the marks list', () => {
  useNotesPage();

  it('shows the empty hint, the rows, and removes a mark with an Undo toast', () => {
    boot();
    expect($('.pnx-ui-slist.marks .pnx-empty').textContent).toBe(en['marks.empty']);
    key('m');
    drop(300, 200);
    expect($$('.pnx-ui-slist.marks .pnx-mrow')).toHaveLength(1);
    click($('.pnx-ui-slist.marks .pnx-mdel'));
    expect($$('.pnx-ui-slist.marks .pnx-mrow')).toHaveLength(0);
    expect(toast()).toContain(en['mark.deleted'].replace('{n}', '1'));
  });
});
