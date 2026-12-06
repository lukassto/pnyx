import { describe, expect, it } from 'vitest';
import { compareVersions } from '../../src/services/semver';

describe('compareVersions', () => {
  it('orders versions with and without a suffix', () => {
    expect(compareVersions('1.2.3', '1.2.3')).toBe(0);
    expect(compareVersions('v1.2.3', '1.10.0')).toBe(-1);
    expect(compareVersions('2.0.0', '1.9.9')).toBe(1);
    expect(compareVersions('1.0.0-rc.1', '1.0.0')).toBe(-1);
    expect(compareVersions('1.0.0', '1.0.0-rc.1')).toBe(1);
    expect(compareVersions('1.0.0-b', '1.0.0-a')).toBe(1);
    expect(compareVersions('1.0.0-a', '1.0.0-b')).toBe(-1);
  });
});
