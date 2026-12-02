import { createHash } from 'node:crypto';
import { brotliDecompressSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const partNames = [
  'payload-v44-00.b64',
  'payload-v44-01.b64',
  'payload-v44-02.b64',
  'payload-v44-03.b64',
  'payload-v44-04.b64',
  'payload-v44-05a.b64',
  'payload-v44-05b.b64',
  'payload-v44-06a.b64',
  'payload-v44-06b.b64',
  'payload-v44-07.b64',
  'payload-v44-08.b64',
  'payload-v44-09.b64',
  'payload-v44-10a.b64',
  'payload-v44-10b.b64',
  'payload-v44-11.b64',
  'payload-v44-12.b64',
  'payload-v44-13a.b64',
  'payload-v44-13b.b64',
  'payload-v44-14.b64',
  'payload-v44-15.b64',
  'payload-v44-16.b64',
  'payload-v44-17a.b64',
  'payload-v44-17b0.b64',
  'payload-v44-17b1.b64',
  'payload-v44-18.b64',
  'payload-v44-19.b64',
  'payload-v44-20.b64',
  'payload-v44-21.b64',
  'payload-v44-22.b64',
  'payload-v44-23.b64',
  'payload-v44-24.b64',
  'payload-v44-25.b64',
  'payload-v44-26.b64',
  'payload-v44-27.b64',
  'payload-v44-28.b64',
  'payload-v44-29.b64',
  'payload-v44-30.b64',
  'payload-v44-31.b64',
];
const encoded = partNames.map((name) => readFileSync(path.join(root, name), 'utf8').trim()).join('');
if (encoded.length !== 63760 || !/^[A-Za-z0-9+/=]+$/.test(encoded)) throw new Error('SHADOW DUEL 4.4 source bundle is missing or malformed.');
const compressed = Buffer.from(encoded, 'base64');
const digest = createHash('sha256').update(compressed).digest('hex');
if (digest !== 'f03095e3b1f3ee8341b1ca14237de2328e4c0e0f826d1e9d65c9759e330794d8') throw new Error(`SHADOW DUEL 4.4 bundle checksum mismatch: ${digest}`);
const archive = brotliDecompressSync(compressed);
const archivePath = path.join(root, 'source-v44.tar');
writeFileSync(archivePath, archive);
execFileSync('tar', ['-xf', archivePath, '-C', root], { stdio: 'inherit' });
unlinkSync(archivePath);
for (const name of partNames) unlinkSync(path.join(root, name));
console.log('SHADOW DUEL 4.4 source extracted and checksum verified.');


// Extract the 5.0 runtime after the legacy 4.4 payload is verified. This keeps
// the existing Render build command compatible while installing only 5.0.
const runtimePartNames = Array.from(
  { length: 9 },
  (_, index) => path.join(root, 'runtime-v5', `part-${String(index).padStart(2, '0')}.b64`)
);
const runtimeEncoded = runtimePartNames.map((file) => readFileSync(file, 'utf8').trim()).join('');
if (runtimeEncoded.length !== 69088 || !/^[A-Za-z0-9+/=]+$/.test(runtimeEncoded)) {
  throw new Error('SHADOW DUEL 5.0 runtime segments are missing or malformed.');
}
const runtimeCompressed = Buffer.from(runtimeEncoded, 'base64');
const runtimeDigest = createHash('sha256').update(runtimeCompressed).digest('hex');
if (runtimeDigest !== 'd96b57f9b8da3644abe3f194551e60a4d6e3f9f6d38b5ed906a2707a6e5153f7') {
  throw new Error(`SHADOW DUEL 5.0 runtime checksum mismatch: ${runtimeDigest}`);
}
const runtimeArchive = brotliDecompressSync(runtimeCompressed);
const runtimeArchivePath = path.join(root, 'source-v50.tar');
writeFileSync(runtimeArchivePath, runtimeArchive);
execFileSync('tar', ['-xf', runtimeArchivePath, '-C', root], { stdio: 'inherit' });
unlinkSync(runtimeArchivePath);
for (const file of runtimePartNames) unlinkSync(file);
console.log('SHADOW DUEL 5.0 source extracted and checksum verified.');
