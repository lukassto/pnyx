import { describe, expect, it } from 'vitest';
import { networkIssues, planNetwork, slideLoads, slideOrigin } from '../../src/media/network';
import type { Deck } from '../../src/model/deck';
import type { Slide } from '../../src/schema/slide';

const slide = (fields: Record<string, unknown>): Slide =>
  ({ id: 'x', notes: '', ...fields }) as unknown as Slide;
const deck = (...slides: Slide[]): Deck => ({ meta: {} as Deck['meta'], slides });

const youtube = slide({ type: 'video', youtube: 'a1B2c3D4ecQ' });
const vimeo = slide({ type: 'video', vimeo: '76979871' });
const local = slide({ type: 'video', src: 'media/clip.mp4' });
const embed = slide({ type: 'demo', url: 'http://localhost:5173', mode: 'embed' });
const windowDemo = slide({ type: 'demo', url: 'https://example.org' });

describe('what a slide wants to load', () => {
  it('names the origin of a player or an embedded demo, and nothing for the rest', () => {
    expect(slideOrigin(youtube)).toBe('https://www.youtube-nocookie.com');
    expect(slideOrigin(vimeo)).toBe('https://player.vimeo.com');
    expect(slideOrigin(embed)).toBe('http://localhost:5173');
    expect(slideOrigin(local)).toBeUndefined();
    expect(slideOrigin(windowDemo)).toBeUndefined();
    expect(slideOrigin(slide({ type: 'demo', app: 'Terminal' }))).toBeUndefined();
    expect(slideOrigin(slide({ type: 'title', title: 'x' }))).toBeUndefined();
  });

  it('gives a demo with a hostile address no origin at all', () => {
    for (const url of ['javascript:alert(1)', 'http://evil.com', 'http://localhost.evil.com'])
      expect(slideOrigin(slide({ type: 'demo', url, mode: 'embed' })), url).toBeUndefined();
  });
});

describe('the plan', () => {
  it('allows only what a slide uses and the owner accepted', () => {
    const plan = planNetwork(deck(youtube, vimeo, embed, local), [
      'youtube',
      'http://localhost:5173',
    ]);
    expect(plan.allowed).toEqual(['https://www.youtube-nocookie.com', 'http://localhost:5173']);
    expect(plan.blocked).toEqual(['https://player.vimeo.com']);
    expect(plan.unused).toEqual([]);
    expect(plan.invalid).toEqual([]);
    expect(slideLoads(plan, youtube)).toBe(true);
    expect(slideLoads(plan, vimeo)).toBe(false);
    expect(slideLoads(plan, local)).toBe(false);
  });

  it('does not widen the policy for an accepted host that no slide uses', () => {
    const plan = planNetwork(deck(local), ['youtube', 'vimeo']);
    expect(plan.allowed).toEqual([]);
    expect(plan.unused).toEqual(['https://www.youtube-nocookie.com', 'https://player.vimeo.com']);
  });

  it('allows nothing by default', () => {
    const plan = planNetwork(deck(youtube, embed), []);
    expect(plan.allowed).toEqual([]);
    expect(plan.blocked).toHaveLength(2);
  });

  it('keeps invalid entries out of the policy and reports them as written', () => {
    const plan = planNetwork(deck(youtube), ['*', 'https://*.youtube.com', 'youtube']);
    expect(plan.invalid).toEqual(['*', 'https://*.youtube.com']);
    expect(plan.allowed).toEqual(['https://www.youtube-nocookie.com']);
  });

  it('reports each part as an issue with the slide and the field', () => {
    const plan = planNetwork(deck(youtube, vimeo, embed), [
      'youtube',
      'https://unused.example.com',
      '*',
    ]);
    const issues = networkIssues(plan);
    const by = (code: string) => issues.filter((i) => i.code === code);
    expect(by('E_TRUST_NET_HOST_INVALID')).toMatchObject([{ severity: 'error' }]);
    expect(by('E_TRUST_NET_ACCEPTED')).toHaveLength(1);
    expect(by('E_TRUST_NET_ACCEPTED')[0]?.message).toContain('https://www.youtube-nocookie.com');
    expect(by('E_TRUST_NET_UNUSED')).toHaveLength(1);
    expect(by('E_TRUST_NET_NOT_ACCEPTED').map((i) => [i.slide, i.path])).toEqual([
      [2, 'vimeo'],
      [3, 'url'],
    ]);
    expect(by('E_TRUST_NET_NOT_ACCEPTED')[0]?.fix).toContain('--accept-network vimeo');
    expect(by('E_TRUST_NET_NOT_ACCEPTED')[1]?.fix).toContain(
      '--accept-network http://localhost:5173',
    );
  });
});

describe('where an accepted host came from', () => {
  it('names the source of each host in the notice', () => {
    const plan = planNetwork(deck(youtube, embed), ['youtube', 'http://localhost:5173'], {
      youtube: 'the flag --accept-network',
      'http://localhost:5173': 'PNYX_ACCEPT_NETWORK',
    });
    const note = networkIssues(plan).find((i) => i.code === 'E_TRUST_NET_ACCEPTED');
    expect(note?.message).toContain(
      'https://www.youtube-nocookie.com (from the flag --accept-network)',
    );
    expect(note?.message).toContain('http://localhost:5173 (from PNYX_ACCEPT_NETWORK)');
  });

  it('shows no source when none was given', () => {
    const note = networkIssues(planNetwork(deck(youtube), ['youtube'])).find(
      (i) => i.code === 'E_TRUST_NET_ACCEPTED',
    );
    expect(note?.message).not.toContain('(from');
  });
});
