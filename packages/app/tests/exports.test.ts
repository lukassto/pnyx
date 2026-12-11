import { describe, expect, it } from 'vitest';
import * as clients from '../src/clients/index';
import * as root from '../src/index';
import * as node from '../src/node/index';
import * as testing from '../src/testing/index';

describe('entry points', () => {
  it('exports the service keys', () => {
    expect(Object.keys(root).sort()).toMatchInlineSnapshot(`
      [
        "APP_CATALOG",
        "APP_DEFAULTS",
        "BROWSER_CHOICES",
        "CHECKS",
        "PRESENT_LAYOUTS",
        "SKILL_DEFAULTS",
        "STDOUT_PATH",
        "agentSessionOf",
        "applyBatchService",
        "applyOperationsService",
        "buildService",
        "captureStdout",
        "conn",
        "connectService",
        "createAccept",
        "createMarking",
        "devService",
        "diffLines",
        "diffService",
        "dirname",
        "doctorService",
        "exportBundleService",
        "exportHandoutService",
        "exportPdfService",
        "exportPptxService",
        "exportTextService",
        "extname",
        "failWith",
        "fill",
        "handoffPrompt",
        "iconsAdd",
        "initExtrasService",
        "initService",
        "isEmptyDiff",
        "join",
        "layoutList",
        "lintService",
        "listTemplates",
        "loadDeck",
        "makeProblem",
        "mcpConfigService",
        "migrateService",
        "planLines",
        "presentService",
        "problem",
        "refuseInAgentSession",
        "relativeToRoot",
        "renderImagesService",
        "scaffoldService",
        "scanProject",
        "serveService",
        "serverFailText",
        "shotsService",
        "skillClients",
        "skillInstallService",
        "splitGitSpec",
        "templateApply",
        "templateList",
        "templateSave",
        "templateShow",
        "themeApply",
        "themeImport",
        "themeList",
        "themeNew",
        "themeShow",
        "updateService",
        "validateService",
      ]
    `);
  });
  it('exports the node ports', () => {
    expect(Object.keys(node).sort()).toMatchInlineSnapshot(`
      [
        "createGit",
        "createLog",
        "createNodeDeps",
        "createNodeFs",
        "createWindowLauncher",
      ]
    `);
  });
  it('exports the client configs', () => {
    expect(Object.keys(clients).sort()).toMatchInlineSnapshot(`
      [
        "CLIENT_META",
        "clientConfig",
        "serverSpec",
      ]
    `);
  });
  it('exports the test fakes', () => {
    expect(Object.keys(testing).sort()).toMatchInlineSnapshot(`
      [
        "VALID_DECK",
        "fakeAgents",
        "fakeBrowser",
        "fakeLauncher",
        "fakePdf",
        "finding",
        "makeDeps",
        "memoryFs",
        "report",
        "syntheticFormats",
      ]
    `);
  });
});
