import { DEFAULTS } from '@pnyx/core';
import { describe, expect, it } from 'vitest';
import { makeStyle, strip } from '../../src/term/style';
import { createWizard } from '../../src/wizard/machine';
import { THEME_LOOKS } from '../../src/wizard/look-data';
import { slidePreview } from '../../src/wizard/preview';
import { deps, make, press, screen, type } from './helpers';

const toLook = (over = {}, preset = {}) => press(make(over, preset), 'return', 'return');

describe('step 3: look', () => {
  it('lists Surprise me first, the six themes with a line each, then Describe it myself', () => {
    const s = screen(toLook());
    expect(s).toContain('How should it look?  3/3');
    expect(s).toMatch(/› Surprise me\s+the agent decides \(default\)/);
    expect(THEME_LOOKS.map((x) => x.name)).toEqual(
      [...DEFAULTS.theme.builtIn].sort(
        (a, b) =>
          THEME_LOOKS.findIndex((t) => t.name === a) - THEME_LOOKS.findIndex((t) => t.name === b),
      ),
    );
    expect(s).toContain('Warm editorial        warm paper, serif titles, rust');
    expect(s).toContain('Describe it myself…');
  });
  it('lists saved templates before Describe it myself', () => {
    const s = screen(toLook({ savedTemplates: () => ['workshop'] }));
    expect(s).toMatch(/workshop\s+saved template[\s\S]*Describe it myself/);
  });
  it('chooses a theme with the arrow keys and shows it in the trail', () => {
    const w = toLook();
    press(w, 'down', 'down', 'return');
    expect(w.phase).toBe('confirm');
    expect(screen(w)).toContain('Look     Clean light');
  });
  it('takes j and k as down and up', () => {
    const w = toLook();
    press(w, 'j', 'j', 'k', 'return');
    expect(screen(w)).toContain('Look     Cyan mint');
  });
  it('describes the look in words, and refuses an empty description', () => {
    const w = toLook();
    for (let i = 0; i < 7; i++) press(w, 'down');
    press(w, 'return');
    expect(screen(w)).toContain('Describe the look in a few words.');
    press(w, 'return');
    expect(screen(w)).toContain('Add a few words');
    type(w, 'calm and warm');
    press(w, 'return');
    expect(w.result().look).toEqual({ kind: 'text', value: 'calm and warm' });
  });
  it('goes back with Left', () => {
    const w = toLook();
    press(w, 'left');
    expect(screen(w)).toContain('2/3');
  });
});

describe('the preview of the highlighted theme', () => {
  it('is three readable text lines in the real colours, not bars', () => {
    const th = THEME_LOOKS[2]!;
    const lines = slidePreview(makeStyle('truecolor'), th, 36);
    expect(lines).toHaveLength(3);
    const plain = lines.map(strip);
    expect(plain[0]).toContain('Quarterly product review');
    expect(plain[1]).toContain('Three ideas in two minutes');
    expect(plain[2]).toContain('Key point');
    expect(lines[0]).toContain('48;2;251;246;238');
    expect(plain.every((l) => Array.from(l).length === 36)).toBe(true);
  });
  it('is left out where the terminal has 16 colours or none', () => {
    expect(slidePreview(makeStyle('16'), THEME_LOOKS[0]!, 36)).toEqual([]);
    expect(slidePreview(makeStyle('mono'), THEME_LOOKS[0]!, 36)).toEqual([]);
  });
  it('shows under the list when a theme is highlighted', () => {
    const w = createWizard({
      style: makeStyle('truecolor'),
      deps: deps(),
      size: { cols: 80, rows: 40 },
    });
    press(w, 'return', 'return', 'down');
    expect(w.render().map(strip).join('\n')).toContain('Key point');
  });
});

describe('summary and result', () => {
  const full = () => {
    const w = make();
    type(w, 'Q3 review');
    press(w, 'return');
    type(w, 'Calm, short.');
    press(w, 'return', 'down', 'down', 'down', 'return');
    return w;
  };
  it('shows Ready when you are with every answer and the files', () => {
    const w = full();
    const s = screen(w);
    expect(w.phase).toBe('confirm');
    expect(s).toContain('Ready when you are');
    expect(s).toContain('Folder   q3-review');
    expect(s).toContain('Title    Q3 review');
    expect(s).toContain('About    Calm, short.');
    expect(s).toContain('Look     Warm editorial');
    expect(s).not.toContain('Builder');
    expect(s).not.toContain('.mcp.json');
    expect(s).toContain('Enter create');
  });
  it('names the agent and says start only when --agent was given', () => {
    const w = make({}, { agent: 'claude-code' });
    press(w, 'return', 'return', 'return');
    const s = screen(w);
    expect(s).toContain('Builder  Claude Code, opens in the new folder');
    expect(s).toContain('Enter start');
  });
  it('says create instead of start with --no-launch, and goes back with Esc', () => {
    const w = make({}, { noLaunch: true, agent: 'claude-code' });
    press(w, 'return', 'return', 'return');
    expect(screen(w)).toContain('Enter create');
    press(w, 'escape');
    expect(w.phase).toBe('ask');
    expect(screen(w)).toContain('How should it look?');
  });
  it('turns Enter into the create phase and the result carries language and aspect', () => {
    const w = full();
    press(w, 'return');
    expect(w.phase).toBe('create');
    expect(w.result()).toMatchObject({ dir: 'q3-review', aspect: '16:9', lang: 'en' });
  });
  it('skips questions that flags answered and shows them in the trail', () => {
    const w = make({}, { title: 'Given', request: 'Text' });
    expect(screen(w)).toContain('3/3');
    expect(screen(w)).toContain('Title   Given');
  });
  it('goes straight to the summary when every question was answered', () => {
    const w = make({}, { title: 'T', request: 'A', look: { kind: 'surprise' } });
    expect(w.phase).toBe('confirm');
  });
});

describe('folder collision', () => {
  const busy = {
    dirState: (d: string) => (d === 'talk' ? ('nonempty' as const) : ('missing' as const)),
  };
  const upToFolder = (w: ReturnType<typeof make>) => {
    type(w, 'Talk');
    press(w, 'return', 'return', 'return');
  };
  it('asks only when the folder made from the title has files', () => {
    const w = make(busy);
    upToFolder(w);
    const s = screen(w);
    expect(s).toContain('talk already has files.');
    expect(s).toContain('Create talk-2 instead');
    press(w, 'return');
    expect(w.result().dir).toBe('talk-2');
  });
  it('can use the folder anyway, or cancel', () => {
    const w = make(busy);
    upToFolder(w);
    press(w, 'down', 'return');
    expect(w.result().dir).toBe('talk');
    const c = make(busy);
    upToFolder(c);
    press(c, 'down', 'down', 'return');
    expect(c.phase).toBe('cancelled');
  });
  it('does not ask for a folder that was given as an argument', () => {
    const w = make({ dirState: () => 'nonempty' }, { dir: 'given' });
    press(w, 'return', 'return', 'return');
    expect(w.phase).toBe('confirm');
    expect(w.result().dir).toBe('given');
  });
});

describe('narrow terminals', () => {
  it('puts the description of a theme under the list below 62 columns', () => {
    const w = press(make({}, {}, { cols: 50, rows: 40 }), 'return', 'return', 'down');
    const lines = w.render().map(strip);
    expect(lines.every((l) => Array.from(l).length <= 50)).toBe(true);
    expect(lines.join('\n')).toContain('deep teal, mint accent');
  });
});
