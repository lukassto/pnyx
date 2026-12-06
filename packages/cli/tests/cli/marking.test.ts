import { describe, expect, it } from 'vitest';
import { configFromEnv } from '../../src/config/env';
import { mergeSettings } from '../../src/config/load';
import { createMarking } from '@pnyx/app';
import { runCli } from '../helpers/host';

describe('marking', () => {
  it('draws the mark by default', () => {
    expect(createMarking({ watermark: true }).resolve()).toEqual({ options: {}, watermark: true });
  });
  it('leaves it out freely, without a licence', () => {
    expect(createMarking({ watermark: false }).resolve().options).toEqual({ watermark: false });
  });
  it('reads PNYX_WATERMARK and the config key', () => {
    const env = configFromEnv((n) => (n === 'PNYX_WATERMARK' ? 'false' : undefined));
    expect(env.ok && mergeSettings(env.value).watermark).toBe(false);
    expect(mergeSettings({ watermark: false }).watermark).toBe(false);
    expect(mergeSettings({}).watermark).toBe(true);
    const bad = configFromEnv((n) => (n === 'PNYX_WATERMARK' ? 'maybe' : undefined));
    expect(!bad.ok && bad.error[0]?.code).toBe('E_CLI_ENV_INVALID');
  });
  it('accepts the flag on build and shows the setting in doctor', async () => {
    expect((await runCli(['build', '--help'])).out).toContain('--no-watermark');
    expect((await runCli(['doctor', '--json'])).out).toContain('"id":"watermark"');
  });
});
