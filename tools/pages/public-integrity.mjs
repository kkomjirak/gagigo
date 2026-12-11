import {createHash} from 'node:crypto';

// Artifact metadata, not an HTTP resource: workflow Pages need not serve this marker.
export const publicationMarker = Object.freeze({path:'.nojekyll',sha256:createHash('sha256').update('').digest('hex')});
const fail = message => { throw new Error(message); };
export function validatePagesManifest(manifest) {
  if (manifest?.schemaVersion !== 2 || !/^[a-f0-9]{40}$/.test(manifest.sourceSha) || !Array.isArray(manifest.files) || !manifest.files.length || !Array.isArray(manifest.publicationMarkers) || manifest.publicationMarkers.length !== 1) fail('Pages manifest requires schema 2; regenerate from newly approved source.');
  const marker = manifest.publicationMarkers[0];
  if (marker?.path !== publicationMarker.path || marker.sha256 !== publicationMarker.sha256) fail('Invalid publication marker contract.');
  const seen = new Set();
  for (const entry of manifest.files) {
    if (typeof entry?.path !== 'string' || entry.path.split('/').some(part => !part || part === '.' || part === '..') || /[\x00-\x20\x7f%?#\\:]/.test(entry.path) || !/^[a-f0-9]{64}$/.test(entry.sha256) || [publicationMarker.path,'prototype/runtime-config.js'].includes(entry.path) || seen.has(entry.path)) fail('Unsafe or duplicate public manifest entry.');
    seen.add(entry.path);
  }
  return manifest;
}
/** Verify every content resource, never forgive a content 404 or hash mismatch. */
export async function verifyPublicContent(manifest, root, get) {
  validatePagesManifest(manifest);
  for (const entry of manifest.files) {
    let response, bytes;
    try {
      response = await get(new URL(entry.path, root).href);
      if (response.status() !== 200) fail('status');
      bytes = await response.body();
    } catch { fail('Public content request failed or returned non-200.'); }
    if (createHash('sha256').update(bytes).digest('hex') !== entry.sha256) fail('Public content integrity mismatch.');
  }
  return {verifiedContent:manifest.files.length,artifactOnlyMarkers:manifest.publicationMarkers.length};
}
