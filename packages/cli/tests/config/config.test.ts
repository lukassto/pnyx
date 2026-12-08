import { describe, expect, it } from 'vitest';
import { resolveAccepted } from '../../src/config/accept';
import { acceptedHosts, configFromEnv, ENV_VARS } from '../../src/config/env';
import { mergeSettings, parseConfig } from '../../src/config/load';
import { configJsonSchema, DEFAULT_SETTINGS } from '../../src/config/schema';

describe('parseConfig', () => {
  it('reads a valid file', () => {
    const r = parseConfig('deck: talk.md\nserve:\n  port: 5000\n', 'pnyx.config.yaml');
    expect(r).toEqual({ ok: true, value: { deck: 'talk.md', serve: { port: 5000 } } });
  });
  it('accepts an empty file', () => {
    expect(parseConfig('', 'f').ok).toBe(true);
  });
  it('rejects unknown keys and bad values with a path', () => {
    const r = parseConfig('bogus: 1\nserve:\n  port: 99999\n', 'f');
    expect(!r.ok && r.error.map((p) => p.path).sort()).toEqual(['', 'serve.port']);
    expect(!r.ok && r.error.some((p) => p.message.includes('bogus'))).toBe(true);
    expect(!r.ok && r.error.every((p) => p.code === 'E_CLI_CONFIG_INVALID')).toBe(true);
  });
  it('rejects broken YAML', () => {
    const r = parseConfig('a: [', 'f');
    expect(!r.ok && r.error[0]?.code).toBe('E_CLI_CONFIG_PARSE');
  });
});

describe('settings layers', () => {
  it('lets later layers win per key', () => {
    const s = mergeSettings({ output: 'a', lint: false }, { output: 'b' });
    expect(s).toMatchObject({ output: 'b', lint: false, deck: DEFAULT_SETTINGS.deck });
  });
  it('reads environment variables', () => {
    const env: Record<string, string> = {
      PNYX_PORT: '5001',
      PNYX_LAN: 'true',
      PNYX_OUTPUT: 'o',
      PNYX_SINGLE_FILE: '0',
    };
    const r = configFromEnv((n) => env[n]);
    expect(r).toEqual({
      ok: true,
      value: { serve: { port: 5001, lan: true }, output: 'o', singleFile: false },
    });
  });
  it.each([
    ['PNYX_PORT', 'abc'],
    ['PNYX_LAN', 'maybe'],
    ['PNYX_PORT', '70000'],
  ])('rejects %s=%s', (name, value) => {
    const r = configFromEnv((n) => (n === name ? value : undefined));
    expect(!r.ok && r.error[0]?.code).toBe('E_CLI_ENV_INVALID');
  });
  it('documents every variable once', () => {
    expect(new Set(ENV_VARS.map((v) => v.name)).size).toBe(ENV_VARS.length);
  });
  it('generates a JSON Schema that forbids extra keys', () => {
    expect(configJsonSchema()).toMatchObject({
      additionalProperties: false,
      title: 'pnyx.config.yaml',
    });
  });
});

describe('accepted network hosts', () => {
  const project = (entries: string[], file = 'pnyx.config.yaml') => ({ entries, file });

  it('reads network.accept from the config file', () => {
    const r = parseConfig('network:\n  accept:\n    - youtube\n    - vimeo\n', 'f');
    expect(r).toEqual({ ok: true, value: { network: { accept: ['youtube', 'vimeo'] } } });
  });
  it('rejects an unknown key and a non-list under network', () => {
    expect(parseConfig('network:\n  allow: [youtube]\n', 'f').ok).toBe(false);
    expect(parseConfig('network:\n  accept: youtube\n', 'f').ok).toBe(false);
    expect(parseConfig('network:\n  accept: [""]\n', 'f').ok).toBe(false);
  });
  it('is closed by default', () => {
    expect(DEFAULT_SETTINGS.acceptEnv).toEqual([]);
    expect(DEFAULT_SETTINGS.acceptProject).toEqual([]);
    expect(resolveAccepted(undefined, [], project([])).hosts).toEqual([]);
  });
  it('reads PNYX_ACCEPT_NETWORK as a comma list', () => {
    const env = configFromEnv((n) =>
      n === 'PNYX_ACCEPT_NETWORK' ? ' youtube, vimeo ,,' : undefined,
    );
    expect(env).toEqual({ ok: true, value: { network: { accept: ['youtube', 'vimeo'] } } });
  });
  it('lets the flag beat the environment and the file, and repeats and splits', () => {
    expect(acceptedHosts(['youtube,vimeo', 'http://localhost:5173'], ['x'])).toEqual([
      'youtube',
      'vimeo',
      'http://localhost:5173',
    ]);
    expect(acceptedHosts('youtube', ['vimeo'])).toEqual(['youtube']);
    expect(acceptedHosts(undefined, ['vimeo'])).toEqual(['vimeo']);
    expect(acceptedHosts(true, ['vimeo'])).toEqual(['vimeo']);
    expect(acceptedHosts([' , '], ['vimeo'])).toEqual(['vimeo']);
  });

  it('names the source of every host: flag, then environment, then the project file', () => {
    const flag = resolveAccepted('http://localhost:5173', ['youtube'], project(['vimeo']));
    expect(flag.hosts).toEqual(['http://localhost:5173']);
    expect(flag.sources).toEqual({ 'http://localhost:5173': 'the flag --accept-network' });
    const env = resolveAccepted(undefined, ['http://localhost:5173'], project(['vimeo']));
    expect(env.hosts).toEqual(['http://localhost:5173']);
    expect(env.sources).toEqual({ 'http://localhost:5173': 'PNYX_ACCEPT_NETWORK' });
    const file = resolveAccepted(undefined, [], project(['vimeo'], 'deck/pnyx.config.yaml'));
    expect(file.hosts).toEqual(['vimeo']);
    expect(file.sources).toEqual({ vimeo: 'the project config deck/pnyx.config.yaml' });
  });

  it('lets a project file accept the two presets only and reports the rest as ignored', () => {
    const r = resolveAccepted(
      undefined,
      [],
      project(['youtube', 'https://evil.example', 'http://localhost:5173', '*', 'vimeo']),
    );
    expect(r.hosts).toEqual(['youtube', 'vimeo']);
    expect(r.ignored).toEqual([
      { host: 'https://evil.example', file: 'pnyx.config.yaml' },
      { host: 'http://localhost:5173', file: 'pnyx.config.yaml' },
      { host: '*', file: 'pnyx.config.yaml' },
    ]);
  });

  it('does not warn about a project file that the flag or the environment replaced', () => {
    expect(resolveAccepted('youtube', [], project(['https://evil.example'])).ignored).toEqual([]);
    expect(
      resolveAccepted(undefined, ['youtube'], project(['https://evil.example'])).ignored,
    ).toEqual([]);
  });
});
