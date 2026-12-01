import { createHash } from 'node:crypto';
import { brotliDecompressSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const partNames = [
  'payload-v43-00.b64',
  'payload-v43-01.b64',
  'payload-v43-02.b64',
  'payload-v43-03a.b64',
  'payload-v43-03b.b64',
  'payload-v43-03c.b64',
  'payload-v43-03d.b64',
  'payload-v43-04.b64',
  'payload-v43-05.b64',
  'payload-v43-06.b64',
  'payload-v43-07.b64',
];
const encoded = partNames
  .map((name) => readFileSync(path.join(root, name), 'utf8').trim())
  .join('');
if (encoded.length !== 59992 || !/^[A-Za-z0-9+/=]+$/.test(encoded)) {
  throw new Error('SHADOW DUEL 4.3 source bundle is missing or malformed.');
}

const compressed = Buffer.from(encoded, 'base64');
const digest = createHash('sha256').update(compressed).digest('hex');
if (digest !== 'a67775b40030589ed55dfda76b873787290602eebc0207d715ae4dbac1877b66') {
  throw new Error(`SHADOW DUEL 4.3 bundle checksum mismatch: ${digest}`);
}

const archive = brotliDecompressSync(compressed);
const archivePath = path.join(root, 'source-v43.tar');
writeFileSync(archivePath, archive);
execFileSync('tar', ['-xf', archivePath, '-C', root], { stdio: 'inherit' });
unlinkSync(archivePath);
for (const name of partNames) unlinkSync(path.join(root, name));
console.log('SHADOW DUEL 4.3 source extracted and checksum verified.');
