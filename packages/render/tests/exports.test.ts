import { describe, expect, it } from 'vitest';
import * as main from '../src/index';

describe('public entry point', () => {
  it('@pnyx/render exports', () => {
    expect(Object.keys(main).sort()).toMatchInlineSnapshot(`
      [
        "BUILTIN_LAYOUTS",
        "BUILTIN_THEMES",
        "CONTRAST_PAIRS",
        "DEFAULT_ICONS",
        "DIAGRAM_ID_ROOT",
        "EDIT_RUNTIME_JS",
        "FONT_MANIFEST",
        "KEYFRAME_PRESETS",
        "KNOWN_PRESETS",
        "LUCIDE_PACK",
        "RUNTIME_PRESETS",
        "SYNC_RUNTIME_JS",
        "animationCss",
        "applyTheme",
        "assembleExtensions",
        "checkContrast",
        "checkSceneSlide",
        "compileThemeCss",
        "contrastRatio",
        "createIconRegistry",
        "createLayoutRegistry",
        "createTemplateLayout",
        "diagramKey",
        "diagramRequests",
        "esc",
        "fillCanvas",
        "frameSourcesOf",
        "html",
        "htmlLayout",
        "iconPackFromSvg",
        "parseColor",
        "qrSvg",
        "renderDeck",
        "resolveTheme",
      ]
    `);
  });
});
