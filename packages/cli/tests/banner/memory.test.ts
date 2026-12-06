import { describe, expect, it } from 'vitest';
import { createBannerMemory } from '../../src/banner/memory';
import { CLI_DEFAULTS } from '../../src/config/defaults';
import { memoryFs } from '@pnyx/app/testing';

describe('banner memory', () => {
  it('is the first run until the marker is written, then never again', async () => {
    const fs = memoryFs({}, '/state');
    const memory = createBannerMemory(fs);
    expect(await memory.isFirstRun()).toBe(true);
    await memory.markShown();
    expect(fs.files.has(CLI_DEFAULTS.banner.markerFile)).toBe(true);
    expect(await memory.isFirstRun()).toBe(false);
    expect(await createBannerMemory(fs).isFirstRun()).toBe(false);
  });

  it('never animates without a state folder and does not fail', async () => {
    const memory = createBannerMemory(undefined);
    expect(await memory.isFirstRun()).toBe(false);
    await expect(memory.markShown()).resolves.toBeUndefined();
  });

  it('ignores a write that throws', async () => {
    const fs = { ...memoryFs(), writeText: () => Promise.reject(new Error('read-only')) };
    await expect(createBannerMemory(fs).markShown()).resolves.toBeUndefined();
  });
});
