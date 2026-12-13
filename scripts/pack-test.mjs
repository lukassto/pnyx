// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
//
// The installer test: packs every package, installs the tarballs in a clean temporary project with
// npm, then runs the real binary: doctor, new, validate, build, and `pnyx mcp` with a tools/list
// request. A second clean project installs only `@pnyx/mcp` and starts its bin, so the server is
// proven to run without the CLI. A third pair of projects, one for npm and one for pnpm, installs
// the CLI next to the optional peers and checks that `pnyx doctor` finds all of them, so `@pnyx/app`
// alone declares the peers and both layouts still hand them to it. It proves that what is published
// works without the workspace. Run `pnpm build` first.
//   node scripts/pack-test.mjs
import { spawn, spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { metaProblems } from './package-meta.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const run = (cmd, args, cwd) => {
  const r = spawnSync(cmd, args, { cwd, encoding: 'utf8' });
  if (r.status !== 0)
    throw new Error(`${cmd} ${args.join(' ')} failed in ${cwd}\n${r.stdout}\n${r.stderr}`);
  return r.stdout;
};

const work = mkdtempSync(join(tmpdir(), 'pnyx-pack-'));
const tarballs = join(work, 'tarballs');
mkdirSync(tarballs);
const names = [];
const dirs = new Map();
for (const dir of readdirSync(join(ROOT, 'packages'))) {
  const pkg = join(ROOT, 'packages', dir);
  let json;
  try {
    json = JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8'));
  } catch {
    continue;
  }
  if (json.private === true) continue;
  run('pnpm', ['pack', '--pack-destination', tarballs], pkg);
  names.push(json.name);
  dirs.set(json.name, dir);
}
const files = Object.fromEntries(
  readdirSync(tarballs).map((f) => [
    f.replace(/^pnyx-/, '@pnyx/').replace(/-\d.*$/, ''),
    join(tarballs, f),
  ]),
);
console.log(`pack: ${Object.keys(files).join(', ')}`);

// The manifest inside each tarball is what npm shows and what provenance checks.
for (const [name, file] of Object.entries(files)) {
  const manifest = JSON.parse(run('tar', ['-xOzf', file, 'package/package.json'], work));
  const wrong = metaProblems(manifest, dirs.get(name) ?? '');
  if (wrong.length > 0) throw new Error(`${name} has wrong package metadata: ${wrong.join('; ')}`);
}
console.log('pack: repository, homepage, bugs, author and keywords are set in every tarball');

const project = join(work, 'project');
mkdirSync(project);
const overrides = Object.fromEntries(
  Object.entries(files).map(([name, file]) => [name, `file:${file}`]),
);
writeFileSync(
  join(project, 'package.json'),
  JSON.stringify(
    {
      name: 'pack-test',
      private: true,
      version: '0.0.0',
      dependencies: { '@pnyx/cli': `file:${files['@pnyx/cli']}` },
      overrides,
    },
    null,
    2,
  ),
);
run('npm', ['install', '--no-audit', '--no-fund', '--ignore-scripts'], project);

const bin = join(project, 'node_modules', '.bin', 'pnyx');
const pnyx = (...args) => run(bin, args, project);
const doctor = JSON.parse(pnyx('doctor', '--json'));
const failed = doctor.data.checks.filter((c) => c.status === 'fail');
if (failed.length > 0) throw new Error(`doctor failed: ${failed.map((c) => c.id).join(', ')}`);
pnyx('new', 'talk', '--title', 'Pack test');
const talk = join(project, 'talk');
const at = (...args) => run(bin, [...args, '--cwd', talk], project);
at('validate');
at('build', '--no-lint', '--quiet');
console.log('pack: doctor, new, validate and build work from the tarballs');

// The skill ships inside @pnyx/cli: a dry run reads it from the installed package and lists no write.
const skill = JSON.parse(pnyx('skill', 'install', '--agent', 'claude-code', '--dry-run', '--json'));
if (skill.data.status !== 'dry-run' || skill.data.fileCount < 2)
  throw new Error(`the skill is not in the CLI package: ${JSON.stringify(skill)}`);
console.log(`pack: the skill ships in @pnyx/cli (${skill.data.fileCount} files)`);

/** Starts an MCP server over stdio, lists its tools and calls `deck_templates`, then stops it. */
const handshake = (command, args, cwd) =>
  new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd, stdio: ['pipe', 'pipe', 'inherit'] });
    const timer = setTimeout(
      () => (child.kill(), reject(new Error(`${command} did not answer`))),
      30_000,
    );
    const send = (message) =>
      child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', ...message })}\n`);
    const answers = {};
    let buffer = '';
    child.stdout.on('data', (chunk) => {
      buffer += chunk;
      for (const line of buffer.split('\n').slice(0, -1)) {
        const msg = JSON.parse(line);
        answers[msg.id] = msg;
        if (msg.id === 1) {
          send({ method: 'notifications/initialized' });
          send({ id: 2, method: 'tools/list' });
          send({ id: 3, method: 'tools/call', params: { name: 'deck_templates', arguments: {} } });
        }
        if (msg.id === 3) {
          clearTimeout(timer);
          child.kill();
          resolve(answers);
        }
      }
      buffer = buffer.slice(buffer.lastIndexOf('\n') + 1);
    });
    send({
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: '2025-06-18',
        capabilities: {},
        clientInfo: { name: 'pack-test', version: '0' },
      },
    });
  });

const expectTools = (answers, what) => {
  const tools = answers[2].result.tools.map((t) => t.name);
  if (!tools.includes('deck_build'))
    throw new Error(`${what}: no deck_build in ${tools.join(', ')}`);
  if (answers[3].result.isError === true)
    throw new Error(`${what}: deck_templates failed: ${JSON.stringify(answers[3].result)}`);
  console.log(`pack: ${what} lists ${tools.length} tools and answers deck_templates`);
};

expectTools(await handshake(bin, ['mcp'], talk), 'pnyx mcp');
expectTools(await handshake('npx', ['--no-install', 'pnyx', 'mcp'], talk), 'npx pnyx mcp');

// MCP only: no CLI in the tree, the server still starts from its own bin.
const lean = join(work, 'mcp-only');
mkdirSync(lean);
writeFileSync(
  join(lean, 'package.json'),
  JSON.stringify(
    {
      name: 'pack-test-mcp',
      private: true,
      version: '0.0.0',
      dependencies: { '@pnyx/mcp': `file:${files['@pnyx/mcp']}` },
      overrides: Object.fromEntries(
        Object.entries(overrides).filter(([name]) => name !== '@pnyx/cli'),
      ),
    },
    null,
    2,
  ),
);
run('npm', ['install', '--no-audit', '--no-fund', '--ignore-scripts'], lean);
if (existsSync(join(lean, 'node_modules', '@pnyx', 'cli')))
  throw new Error('@pnyx/mcp pulled in @pnyx/cli');
expectTools(await handshake(join(lean, 'node_modules', '.bin', 'pnyx-mcp'), [], lean), 'pnyx-mcp');
expectTools(await handshake('npx', ['--no-install', '@pnyx/mcp'], lean), 'npx @pnyx/mcp');
console.log('pack: @pnyx/mcp runs without @pnyx/cli installed');

// The optional peers live in the project next to the CLI. Only `@pnyx/app` declares them and loads
// them, so each package manager must link them into the copy of `app` that the CLI uses. npm hoists
// into one folder. pnpm links peers into a copy per context and does not hoist them for packages.
const appManifest = JSON.parse(readFileSync(join(ROOT, 'packages', 'app', 'package.json'), 'utf8'));
const peers = Object.fromEntries(
  Object.entries(appManifest.peerDependencies).map(([name, range]) => [
    name,
    files[name] === undefined ? range : `file:${files[name]}`,
  ]),
);
const PEER_CHECKS = ['playwright', 'pdf-lib', 'fontkit', 'mermaid', 'lint', 'mcp'];
const withPeers = (manager) => {
  const dir = join(work, `peers-${manager}`);
  mkdirSync(dir);
  const manifest = { name: `peers-${manager}`, private: true, version: '0.0.0' };
  const dependencies = { '@pnyx/cli': `file:${files['@pnyx/cli']}`, ...peers };
  if (manager === 'npm') {
    writeFileSync(
      join(dir, 'package.json'),
      JSON.stringify({ ...manifest, dependencies, overrides }),
    );
    run('npm', ['install', '--no-audit', '--no-fund', '--ignore-scripts'], dir);
  } else {
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ ...manifest, dependencies }));
    const lines = Object.entries(overrides).map(([name, spec]) => `  '${name}': '${spec}'`);
    writeFileSync(join(dir, 'pnpm-workspace.yaml'), `overrides:\n${lines.join('\n')}\n`);
    run('pnpm', ['install', '--ignore-scripts'], dir);
  }
  const checks = JSON.parse(
    run(join(dir, 'node_modules', '.bin', 'pnyx'), ['doctor', '--json'], dir),
  ).data.checks;
  const bad = PEER_CHECKS.filter((id) => checks.find((c) => c.id === id)?.status !== 'ok');
  if (bad.length > 0) throw new Error(`${manager}: peers not found by the CLI: ${bad.join(', ')}`);
  console.log(`pack: ${manager} hands ${PEER_CHECKS.join(', ')} to the CLI`);
};
withPeers('npm');
withPeers('pnpm');
