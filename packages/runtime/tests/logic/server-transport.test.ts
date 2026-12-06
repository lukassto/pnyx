import { describe, expect, it } from 'vitest';
import { backoffMs, createServerTransport } from '../../src/sync/server-transport';
import type { SourceLike } from '../../src/sync/server-transport';
import { fakeClock } from '../helpers/fakes';

function setup() {
  const clock = fakeClock();
  const sources: (SourceLike & { fire(data: unknown): void })[] = [];
  const posts: { url: string; body: string; token: string }[] = [];
  const states: string[] = [];
  const transport = createServerTransport({
    open: (url) => {
      const handlers: ((e: { data: unknown }) => void)[] = [];
      const source = {
        url,
        onopen: null,
        onerror: null,
        closed: false,
        addEventListener: (_t: 'message', fn: (e: { data: unknown }) => void) =>
          void handlers.push(fn),
        close() {
          this.closed = true;
        },
        fire: (data: unknown) => handlers.forEach((h) => h({ data })),
      };
      sources.push(source);
      return source;
    },
    post: (url, body, token) => Promise.resolve((posts.push({ url, body, token }), true)),
    clock,
    random: () => 1,
    token: 'tok',
    onState: (s) => void states.push(s),
  });
  return { clock, sources, posts, states, transport };
}

describe('server transport', () => {
  it('opens the stream with the token and passes text to the subscriber', () => {
    const { sources, transport } = setup();
    const got: string[] = [];
    transport.subscribe((t) => got.push(t));
    expect(sources[0]).toMatchObject({ url: '/__pnyx/events?token=tok' });
    sources[0]?.fire('{"v":1}');
    sources[0]?.fire(42);
    expect(got).toEqual(['{"v":1}']);
  });
  it('posts messages with the bearer token', () => {
    const { posts, transport } = setup();
    transport.send('{"k":"nav"}');
    expect(posts).toEqual([{ url: '/__pnyx/command', body: '{"k":"nav"}', token: 'tok' }]);
  });
  it('reconnects with growing delays and starts again after a success', () => {
    const { clock, sources, states, transport } = setup();
    transport.subscribe(() => undefined);
    sources[0]?.onerror?.();
    expect(sources[0]).toMatchObject({ closed: true });
    clock.advance(499);
    expect(sources).toHaveLength(1);
    clock.advance(1);
    expect(sources).toHaveLength(2);
    sources[1]?.onerror?.();
    clock.advance(999);
    expect(sources).toHaveLength(2);
    clock.advance(1);
    expect(sources).toHaveLength(3);
    sources[2]?.onopen?.();
    sources[2]?.onerror?.();
    clock.advance(500);
    expect(sources).toHaveLength(4);
    expect(states).toEqual(['retry', 'retry', 'open', 'retry']);
  });
  it('stops for good after close', () => {
    const { clock, sources, transport } = setup();
    transport.subscribe(() => undefined);
    sources[0]?.onerror?.();
    transport.close();
    clock.advance(60_000);
    expect(sources).toHaveLength(1);
  });
});

describe('backoff', () => {
  it('doubles up to the cap and is jittered between half and full', () => {
    expect([0, 1, 2, 3].map((n) => backoffMs(n, 1))).toEqual([500, 1000, 2000, 4000]);
    expect(backoffMs(30, 1)).toBe(15000);
    expect(backoffMs(0, 0)).toBe(250);
  });
});
