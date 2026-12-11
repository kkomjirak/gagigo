import {readFile, writeFile, readdir, lstat, realpath, mkdir, rm} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {publicationMarker} from './public-integrity.mjs';

const configPath = 'prototype/runtime-config.js';
const sourceConfig = 'globalThis.__GAGIGO_RUNTIME_CONFIG__ ??= Object.freeze({kakaoMapJavaScriptKey:null});';
const excludedDirectories = new Set(['.git', '.superpowers', '.pages', 'node_modules', 'test-results', 'playwright-report', 'coverage', 'evidence', 'logs', 'traces', 'screenshots', '.cache', '.local-audit', '.impeccable', 'tmp', '__pycache__']);
const excludedFile = /(?:^\.env(?:\.|$)|^\.pages-manifest\.json$|^credentials\.json$|^service-account.*\.json$|\.(?:log|trace|har|zip|pem|key|p12|pfx|jks|keystore)$)/i;
const fail = code => { throw new Error(code); };
const within = (child, parent) => child === parent || child.startsWith(`${parent}${path.sep}`);
const compare = (a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0;
async function statOrNull(target) {
  try { return await lstat(target); } catch (error) { if (error.code === 'ENOENT') return null; throw error; }
}
async function destination(target) {
  const absolute = path.resolve(target);
  // Resolve existing parents so a symlinked ancestor cannot bypass overlap checks.
  const parent = await realpath(path.dirname(absolute));
  const resolved = path.join(parent, path.basename(absolute));
  const stat = await statOrNull(resolved);
  if (stat?.isSymbolicLink()) fail('UNSAFE_DESTINATION');
  return {resolved, stat};
}
async function collect(source, prefix = '') {
  const files = [];
  for (const entry of await readdir(path.join(source, prefix), {withFileTypes:true})) {
    if (excludedDirectories.has(entry.name) || excludedFile.test(entry.name)) continue;
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isSymbolicLink()) fail('SOURCE_SYMLINK');
    if (entry.isDirectory()) files.push(...await collect(source, relative));
    else if (entry.isFile()) files.push({path:relative, bytes:await readFile(path.join(source, relative))});
    else fail('UNSUPPORTED_SOURCE_ENTRY');
  }
  return files.sort(compare);
}
/** Stage a browser-public configuration without changing source or logging data. */
export async function buildPages({source, output, manifest, sourceSha, key}) {
  if (typeof sourceSha !== 'string' || !/^[a-f0-9]{40}$/.test(sourceSha)) fail('INVALID_SOURCE_SHA');
  if (typeof key !== 'string' || key.length < 8 || key.length > 200 || key !== key.trim() || /[\x00-\x1f\x7f]/.test(key) || key === '[REDACTED]') fail('INVALID_PUBLIC_KEY');
  if (![source, output, manifest].every(value => typeof value === 'string' && value.length > 0)) fail('INVALID_PATH');
  const sourceStat = await lstat(path.resolve(source));
  if (!sourceStat.isDirectory() || sourceStat.isSymbolicLink()) fail('INVALID_SOURCE');
  const sourceRoot = await realpath(source);
  const staged = await destination(output), evidence = await destination(manifest);
  // Limit replacement to explicitly named disposable staging targets; never an arbitrary directory.
  if (path.basename(staged.resolved) !== '.pages' || path.basename(evidence.resolved) !== '.pages-manifest.json' || path.dirname(staged.resolved) !== path.dirname(evidence.resolved)) fail('UNSAFE_DESTINATION');
  if (within(staged.resolved, sourceRoot) || within(sourceRoot, staged.resolved) || within(evidence.resolved, sourceRoot) || within(evidence.resolved, staged.resolved)) fail('OVERLAPPING_PATHS');
  if ((staged.stat && !staged.stat.isDirectory()) || (evidence.stat && !evidence.stat.isFile())) fail('UNSAFE_DESTINATION');
  const files = await collect(sourceRoot);
  if (files.find(file => file.path === configPath)?.bytes.toString('utf8').trim() !== sourceConfig) fail('SOURCE_CONFIG_NOT_NULL');
  const marker = files.find(file => file.path === publicationMarker.path);
  if (!marker || marker.bytes.length !== 0) fail('INVALID_PUBLICATION_MARKER');
  const encoded = JSON.stringify({kakaoMapJavaScriptKey:key}).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  const generated = `globalThis.__GAGIGO_RUNTIME_CONFIG__ = Object.freeze(${encoded});\n`;
  const hashes = files.filter(file => file.path !== configPath && file.path !== publicationMarker.path).map(file => ({path:file.path, sha256:createHash('sha256').update(file.bytes).digest('hex')}));
  // Validation and source reads finish before replacing either disposable target.
  await rm(staged.resolved, {recursive:true, force:true});
  await rm(evidence.resolved, {force:true});
  try {
    for (const file of files) {
      const target = path.join(staged.resolved, file.path);
      await mkdir(path.dirname(target), {recursive:true});
      await writeFile(target, file.path === configPath ? generated : file.bytes, {mode:0o644});
    }
    await writeFile(evidence.resolved, `${JSON.stringify({schemaVersion:2, sourceSha, files:hashes, publicationMarkers:[publicationMarker]}, null, 2)}\n`, {mode:0o600});
  } catch {
    await rm(staged.resolved, {recursive:true, force:true});
    await rm(evidence.resolved, {force:true});
    fail('STAGING_WRITE_FAILED');
  }
  return {sourceSha, fileCount:files.length};
}
function parseArgs(args) {
  const names = {'--source':'source', '--output':'output', '--manifest':'manifest', '--source-sha':'sourceSha'};
  const options = {};
  for (let i = 0; i < args.length; i += 2) {
    const name = names[args[i]];
    if (!name || Object.hasOwn(options, name) || !args[i + 1] || args[i + 1].startsWith('--')) fail('INVALID_ARGUMENTS');
    options[name] = args[i + 1];
  }
  if (Object.keys(options).length !== 4) fail('INVALID_ARGUMENTS');
  return options;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    await buildPages({...parseArgs(process.argv.slice(2)), key:process.env.KAKAO_MAP_JAVASCRIPT_KEY});
    process.stdout.write('Pages staging complete.\n');
  } catch {
    // No raw exception/path/key reaches CI logs, even on filesystem failures.
    process.stderr.write('Pages staging failed; check arguments, key configuration, source fallback and safe staging paths.\n');
    process.exitCode = 1;
  }
}
