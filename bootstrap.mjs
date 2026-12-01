import { execFileSync } from 'node:child_process';
import { readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const partNames = [
  'release-v3-00a.b64',
  'release-v3-00b.b64',
  'release-v3-00c.b64',
  'release-v3-00d.b64',
  ...Array.from({ length: 11 }, (_, i) => `release-v3-${String(i + 1).padStart(2, '0')}.b64`),
];
const encoded = partNames
  .map((name) => readFileSync(path.join(root, name), 'utf8').trim())
  .join('');
if (encoded.length !== 41708 || !/^[A-Za-z0-9+/=]+$/.test(encoded)) {
  throw new Error('SHADOW DUEL 3.1 source bundle is missing or malformed.');
}

const archivePath = path.join(root, 'source.bundle.tgz');
writeFileSync(archivePath, Buffer.from(encoded, 'base64'));
execFileSync('tar', ['-xzf', archivePath, '-C', root], { stdio: 'inherit' });
unlinkSync(archivePath);
for (const name of partNames) unlinkSync(path.join(root, name));
console.log('SHADOW DUEL 3.1 source extracted successfully.');
