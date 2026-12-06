import { makeDeps } from '@pnyx/app/testing';
import { describe, expect, it } from 'vitest';
import { lintReport } from '../src/services/lint-report';
import { templateDetail } from '../src/services/template-detail';

describe('lintReport', () => {
  it('reports the findings as a value and says the browser lint did not run', async () => {
    const r = await lintReport(makeDeps().deps, { deck: undefined, outputDir: 'dist' });
    expect(r.ok && r.value.browserLint).toBe(false);
  });

  it('returns a deck that cannot be read as an error value', async () => {
    const r = await lintReport(makeDeps({}).deps, { deck: undefined, outputDir: 'dist' });
    expect(!r.ok && r.error[0]?.code).toBe('E_FS_NOT_FOUND');
  });
});

describe('templateDetail', () => {
  it('lists the variables and the slides of a template', async () => {
    const r = await templateDetail(makeDeps().deps, 'templates', 'blank');
    expect(r.ok && r.value).toMatchObject({ name: 'blank', origin: 'builtin' });
    expect(r.ok && r.value.slides.length).toBeGreaterThan(0);
  });

  it('names a template that does not exist', async () => {
    const r = await templateDetail(makeDeps().deps, 'templates', 'nope');
    expect(!r.ok && r.error[0]?.code).toBe('E_CLI_TEMPLATE_NOT_FOUND');
  });
});
