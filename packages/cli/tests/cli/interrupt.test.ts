import { describe, expect, it } from 'vitest';
import { abortOnSignals } from '../../src/cli/interrupt';
import type { InterruptDeps, InterruptName } from '../../src/cli/interrupt';

// The real-signal tests cannot run on Windows, where a signal ends a process without its handlers.
// This drives the handler with a fake signal source, so the logic is covered everywhere.
function setup() {
  const listeners = new Map<InterruptName, () => void>();
  const log = {
    written: [] as string[],
    exits: [] as number[],
    timers: [] as { fn: () => void; ms: number }[],
  };
  const deps: InterruptDeps = {
    on: (name, listener) => void listeners.set(name, listener),
    write: (text) => void log.written.push(text),
    exit: (code) => void log.exits.push(code),
    later: (fn, ms) => void log.timers.push({ fn, ms }),
    number: (name) => (name === 'SIGINT' ? 2 : 15),
    message: 'Interrupted.',
    graceMs: 1500,
  };
  const signal = abortOnSignals(deps);
  return { signal, log, emit: (name: InterruptName) => listeners.get(name)?.() };
}

describe('interrupt handler', () => {
  it('prints Interrupted. once and aborts the signal that serve, dev and present wait on', () => {
    const t = setup();
    expect(t.signal.aborted).toBe(false);
    t.emit('SIGINT');
    expect(t.signal.aborted).toBe(true);
    expect(t.log.written).toEqual(['Interrupted.\n']);
    expect(t.log.exits).toEqual([]);
  });
  it('leaves at once with 130 on a second Ctrl+C and prints nothing more', () => {
    const t = setup();
    t.emit('SIGINT');
    t.emit('SIGINT');
    expect(t.log.exits).toEqual([130]);
    expect(t.log.written).toHaveLength(1);
  });
  it('leaves after the grace time when the command does not stop', () => {
    const t = setup();
    t.emit('SIGINT');
    expect(t.log.timers.map((x) => x.ms)).toEqual([1500]);
    t.log.timers[0]?.fn();
    expect(t.log.exits).toEqual([130]);
  });
  it('says nothing on SIGTERM but aborts and exits with 143 after the grace time', () => {
    const t = setup();
    t.emit('SIGTERM');
    expect(t.signal.aborted).toBe(true);
    expect(t.log.written).toEqual([]);
    t.log.timers[0]?.fn();
    expect(t.log.exits).toEqual([143]);
  });
  it('treats a SIGTERM after a SIGINT as the second signal', () => {
    const t = setup();
    t.emit('SIGINT');
    t.emit('SIGTERM');
    expect(t.log.exits).toEqual([143]);
  });
});
