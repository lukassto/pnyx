// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// The one schema of config/defaults.yaml and config/theme.yaml. It lives outside the packages so
// the generator can import it without adding weight to any bundle. Every object is strict, so a
// misspelled key fails the generator instead of being ignored.
import { z } from 'zod';
import { CssSchema } from './schema-css.ts';

const ms = z.number().int().positive().max(600_000);
const px = z.number().int().nonnegative();
const name = z.string().min(1).max(80);
const url = z.string().regex(/^https?:\/\/\S+$/);
const route = z.string().regex(/^\/[\w./-]+$/);
// Quoted in YAML. Three, six or eight digits, as CSS reads them.
const hex = z.string().regex(/^#(?:[0-9A-Fa-f]{3}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$/);
const rgb = z.tuple([
  z.number().int().min(0).max(255),
  z.number().int().min(0).max(255),
  z.number().int().min(0).max(255),
]);
const palette256 = z.number().int().min(0).max(255);
const grey = z.number().min(0).max(1);

/** A strict object whose listed keys all have the same value schema. */
const group = <K extends string, S extends z.ZodType>(schema: S, ...keys: K[]) =>
  z.strictObject(Object.fromEntries(keys.map((key) => [key, schema])) as Record<K, S>);
const names = <K extends string>(...keys: K[]) => group(name, ...keys);
const times = <K extends string>(...keys: K[]) => group(ms, ...keys);
const browser = (kind: 'chromium' | 'firefox' | 'safari') =>
  z.strictObject({
    label: name,
    kind: z.literal(kind),
    mac: z.array(z.string().min(1)),
    win: z.array(z.string().min(1)),
    linux: z.array(z.string().min(1)),
  });
const colours = <K extends string>(...keys: K[]) => group(hex, ...keys);
// A colour as a hue in degrees and an OKLCH chroma, for colours whose lightness the theme sets.
const hueChroma = z.strictObject({
  hue: z.number().min(0).max(360),
  chroma: z.number().min(0).max(0.4),
});

const themeColours = colours(
  'bg',
  'bgAlt',
  'surface',
  'ink',
  'muted',
  'dim',
  'accent',
  'accentAlt',
  'good',
  'bad',
  'line',
);
const themeSet = z.strictObject({ colors: themeColours, colorsAlt: themeColours.optional() });
const pair = z.tuple([z.number().int().positive(), z.number().int().positive()]);
const fillDensity = z.strictObject({
  scale: z.number().positive(),
  side: z.number().min(0).max(0.2),
});
const stageHeights = z.strictObject({ '16:9': px, '16:10': px, '4:3': px });

export const DefaultsSchema = z.strictObject({
  shared: z.strictObject({
    hosts: names('loopback', 'loopbackV6', 'loopbackMapped', 'name', 'any'),
    files: names(
      'deck',
      'outputDir',
      'shotsDir',
      'templatesDir',
      'assetsDir',
      'themesDir',
      'layoutsDir',
      'iconsDir',
      'stateDir',
      'depsDir',
      'gitDir',
    ),
    network: group(url, 'youtubeEmbed', 'youtubeSite', 'youtubeShort', 'vimeoEmbed', 'vimeoSite'),
    pages: names('deck', 'notes'),
    paths: group(route, 'events', 'command', 'capabilities'),
    devFiles: names('live', 'editScript'),
  }),
  runtime: z.strictObject({
    backoff: times('baseMs', 'maxMs'),
    heartbeatMs: ms,
    pointerThrottleMs: ms,
    pointerFadeMs: ms,
    pointerHideMs: ms,
    liveThrottleMs: ms,
    repeat: times('startMs', 'minMs', 'steadyMs'),
    toastMs: ms,
    frameLoadMs: ms,
    transitionMs: ms,
    presetMs: ms,
    arrow: times('throttleMs', 'easeMs'),
    handoffMs: ms,
    idle: times('chromeMs', 'cursorMs'),
    controls: z.strictObject({ zonePct: z.number().int().min(1).max(30), hideMs: ms }),
    notes: z.strictObject({
      ...times('undoMs', 'flashMs', 'storeDelayMs', 'editDebounceMs').shape,
      settingsFile: name,
    }),
    present: times('gotoTimeoutMs', 'restoreToastDelayMs', 'restoreToastMs', 'longPressMs'),
    speaker: z.strictObject({
      ...times(
        'tipDelayMs',
        'tipNeighbourMs',
        'toastLifeMs',
        'toastHoverMs',
        'hintDelayMs',
        'runDelayMs',
      ).shape,
      accent: hueChroma,
      accents: z
        .array(hueChroma.extend({ id: z.string().regex(/^[a-z]+$/), cue: z.boolean().optional() }))
        .min(1),
      cueChromaMax: z.number().min(0).max(0.4),
      cues: z.strictObject({
        do: hueChroma,
        ask: hueChroma,
        point: hueChroma,
        pause: hueChroma,
        time: hueChroma,
        demo: hueChroma,
      }),
      folders: z.strictObject({ user: z.string().min(1), project: z.string().min(1) }),
      serverCommand: z.string().min(1).max(80),
      prefs: z.strictObject({
        theme: z.enum(['graphite', 'paper', 'midnight', 'auto']),
        density: z.enum(['comfortable', 'compact']),
        notesSize: z.strictObject({
          px: z.number().int().min(8).max(96),
          min: z.number().int().min(8).max(96),
          max: z.number().int().min(8).max(96),
        }),
        displaySize: z.enum(['auto', '1280', '1440', '1728', '2560', '3440']),
        timerMode: z.enum(['both', 'elapsed', 'remaining', 'plan', 'clock', 'slide', 'none']),
        toleranceSec: z.number().int().min(0).max(600),
        timerStart: z.enum(['manual', 'advance', 'key']),
        clock: z.enum(['24', '12']),
        warnAtMin: z.enum(['off', '2', '5', '10']),
        nextMode: z.enum(['off', 'single', 'strip']),
        nextCount: z.number().int().min(2).max(6),
        slideDefaultSec: z.number().int().min(10).max(3600),
        budgetMode: z.enum(['spread', 'fixed']),
        budgetMinSec: z.number().int().min(1).max(600),
        budgetStepSec: z.number().int().min(1).max(60),
        cueStyle: z.enum(['card', 'line']),
        statusLabel: z.enum(['auto', 'always', 'dot']),
        dock: z.enum(['bottom', 'top', 'left', 'right']),
        layoutId: z.string().min(1).max(40),
        layoutScope: z.enum(['user', 'project']),
        bar: z.strictObject({
          start: z.array(z.string().min(1).max(20)).max(12),
          center: z.array(z.string().min(1).max(20)).max(12),
          end: z.array(z.string().min(1).max(20)).max(12),
        }),
        pins: z.array(z.string().min(1).max(60)).max(12),
        recentColours: z.number().int().min(1).max(12),
        recentLayouts: z.number().int().min(1).max(12),
        recentCommands: z.number().int().min(1).max(12),
      }),
    }),
  }),
  render: z.strictObject({
    names: names('css', 'deckJs', 'notesJs'),
    speakerFonts: z.array(z.string()).min(1),
  }),
  app: z.strictObject({
    names: z.strictObject({
      ...names(
        'config',
        'theme',
        'layoutDef',
        'agents',
        'gitignore',
        'templateManifest',
        'componentsDir',
        'contactSheet',
        'script',
        'pdf',
        'handout',
        'pptx',
        'bundle',
        'diffImage',
        'customCss',
        'marksSuffix',
        'session',
        'customScript',
        'scriptsDir',
        'diagramCache',
        'presenterLayoutsDir',
      ).shape,
      skillDirs: z.array(name),
    }),
    mcpConfigFiles: z.array(z.tuple([name, name])),
    userDirs: z.strictObject({
      app: name,
      templates: name,
      config: z.array(name),
      state: z.array(name),
    }),
    update: z.strictObject({ registry: url, changelog: url, releases: url, timeoutMs: ms }),
    server: z.strictObject({
      port: z.number().int().min(1024).max(65535),
      parseBase: url,
      heartbeatMs: ms,
      toastMs: ms,
    }),
    docs: group(
      url,
      'claudeCode',
      'claudeDesktop',
      'codex',
      'vscode',
      'cursor',
      'windsurf',
      'zed',
      'gemini',
      'hermes',
      'cline',
      'continue',
      'goose',
      'opencode',
      'jetbrains',
      'copilotCli',
      'amp',
      'crush',
      'qwen',
      'droid',
      'kimi',
      'roo',
      'generic',
      'crushConfig',
    ),
    connectDocs: group(url, 'geminiRepo', 'vscodeCopilot', 'kimiReference'),
    links: group(url, 'opencodeSchema', 'vscodeRedirect', 'badge'),
    devPaths: names('edit', 'marks', 'reload', 'sync', 'clicker', 'clickerData', 'layouts'),
    browser: times('settleMs', 'navigationTimeoutMs'),
    present: z.strictObject({
      window: z.strictObject({ width: px, height: px }),
      ...times('stopGraceMs', 'mergedMs').shape,
      profilePrefix: name,
      macOpen: name,
      browsers: z.strictObject({
        chrome: browser('chromium'),
        edge: browser('chromium'),
        brave: browser('chromium'),
        firefox: browser('firefox'),
        safari: browser('safari'),
      }),
    }),
    gitTimeoutMs: ms,
    connect: times(
      'addTimeoutMs',
      'listTimeoutMs',
      'removeTimeoutMs',
      'handshakeTimeoutMs',
      'registeredTimeoutMs',
      'browserInstallTimeoutMs',
    ),
    skill: names('dirName', 'markerFile', 'packageDir'),
    browserInstall: names('package', 'binary'),
    clientTimeoutSec: z.number().int().positive().max(3600),
  }),
  cli: z.strictObject({
    issuesUrl: url,
    shutdownGraceMs: ms,
    watchDebounceMs: ms,
    openGraceMs: ms,
    clicker: times('toastMs', 'baseBackoffMs', 'maxBackoffMs', 'reloadDelayMs', 'tickMs'),
    banner: z.strictObject({
      ...times('stepMs', 'revealMs').shape,
      sessionFile: name,
      sessionIdleMin: z.number().int().positive().max(1440),
    }),
    term: times('spinnerMs', 'spinnerDelayMs'),
    wizard: z.strictObject({
      ...times('lineMs', 'spinMs', 'handoverMs').shape,
      defaultDir: name,
      editorFile: name,
    }),
  }),
  mcp: names('tempDir'),
  site: z.strictObject({
    ...group(url, 'origin', 'repoUrl', 'repoBlobUrl', 'npmUrl').shape,
    base: route,
  }),
});

const ground = <T extends z.ZodType>(item: T) => z.strictObject({ dark: item, light: item });
const stand = z.strictObject({ dark: palette256, light: palette256 });
const ansi = (i16Extra: z.ZodRawShape = {}) =>
  z.strictObject({ ...i16Extra, i256: stand, i16: palette256 });
const glyph = z.string().min(1).max(12);
/** The terminal glyphs, a Unicode set and its ASCII stand-ins with the same keys. */
const glyphSet = () =>
  group(
    glyph,
    'ok',
    'fail',
    'warn',
    'info',
    'step',
    'done',
    'arrow',
    'pointer',
    'dot',
    'ellipsis',
    'bar',
    'rule',
    'box',
    'spinner',
  );
const glyphSets = () => z.strictObject({ unicode: glyphSet(), ascii: glyphSet() });

export const ThemeSchema = z.strictObject({
  css: CssSchema,
  shared: z.strictObject({
    stage: z.strictObject({
      width: px,
      heights: stageHeights,
      fill: z.strictObject({
        canvas: pair,
        narrowest: pair,
        widest: pair,
        density: z.strictObject({
          compact: fillDensity,
          comfortable: fillDensity,
          roomy: fillDensity,
        }),
        measure: z.number().positive(),
        type: group(px, 'hero', 'statement', 'title'),
        export: pair,
        lint: z.array(pair).min(1),
      }),
      safe: group(px, 'x', 'top', 'bottom', 'footer'),
    }),
  }),
  render: z.strictObject({
    grid: group(px, 'columns', 'gutter'),
    spacing: z.array(px),
    type: group(
      px,
      'hero',
      'statement',
      'bigNumber',
      'h1',
      'h2',
      'title',
      'h3',
      'body',
      'bodySmall',
      'caption',
      'footer',
      'code',
    ),
    motion: z.strictObject({
      ...times('microMs', 'slideMs', 'staggerMs', 'reducedMs').shape,
      maxStagger: z.number().int().positive(),
      easeOut: name,
      easeInOut: name,
      distancePx: px,
    }),
    colour: colours('paper', 'ink', 'shade', 'shadeCool'),
    mark: z.strictObject({
      offset: group(px, 'bottom', 'top'),
      logoHeight: px,
      gap: px,
      fontSize: px,
      opacity: grey,
      zIndex: z.number().int().positive(),
    }),
    themes: z.strictObject({
      'cyan-mint': themeSet,
      'clean-light': themeSet,
      'warm-editorial': themeSet,
      'mono-terminal': themeSet,
      'bold-gradient': themeSet,
      'mono-bw': themeSet,
    }),
  }),
  runtime: z.strictObject({
    palette: z.strictObject({
      themed: colours('accent', 'accent-alt', 'good', 'bad', 'ink'),
      fixed: colours('yellow', 'blue', 'magenta'),
    }),
    onColour: colours('dark', 'light'),
    ui: z.strictObject({
      ink: z.array(hex).length(10),
      favicon: colours('tile', 'mark', 'idle', 'warn', 'danger'),
      themePreview: z.strictObject({
        graphite: z.array(hex).length(3),
        midnight: z.array(hex).length(3),
        paper: z.array(hex).length(3),
      }),
      preview: colours('outline', 'track'),
    }),
  }),
  app: z.strictObject({
    toast: colours('ink', 'bad', 'good'),
    sheet: colours('page', 'line', 'label', 'empty'),
    handout: group(grey, 'ink', 'muted', 'frame'),
  }),
  cli: z.strictObject({
    clicker: z.strictObject({
      ...colours('ground', 'ink', 'muted', 'soft', 'button', 'primary', 'good', 'bad', 'focus')
        .shape,
      pace: colours('on', 'behind', 'ahead'),
    }),
    banner: z.strictObject({
      gradient: ground(z.tuple([hex, hex, hex])),
      ramp256: z.array(palette256).length(7),
      i16: group(palette256, 'name', 'nameBright'),
    }),
    term: z.strictObject({
      mint: ansi({ dark: rgb, light: rgb }),
      warn: ansi({ dark: rgb, light: rgb }),
      error: ansi({ dark: rgb, light: rgb }),
    }),
    glyphs: glyphSets(),
  }),
  site: z.strictObject({
    brandBackground: hex,
    exampleColour: hex,
    themeColourLight: hex,
    fallbackColour: hex,
    diagram: ground(colours('box', 'surface', 'ink', 'line', 'edge', 'frame', 'cluster')),
  }),
});

/** The two YAML files, by their name without extension. */
export const ConfigSchema = z.strictObject({ defaults: DefaultsSchema, theme: ThemeSchema });
export type Config = z.infer<typeof ConfigSchema>;
