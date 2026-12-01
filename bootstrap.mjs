import { execFileSync } from 'node:child_process';
import { readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const partNames = Array.from({ length: 10 }, (_, i) =>
  `payload-v3-${String(i).padStart(2, '0')}.b64`
);
const encoded = partNames
  .map((name) => readFileSync(path.join(root, name), 'utf8').trim())
  .join('');
if (encoded.length !== 44764 || !/^[A-Za-z0-9+/=]+$/.test(encoded)) {
  throw new Error('SHADOW DUEL 1.3.0 source bundle is missing or malformed.');
}

const archivePath = path.join(root, 'source-v3.tgz');
writeFileSync(archivePath, Buffer.from(encoded, 'base64'));
execFileSync('tar', ['-xzf', archivePath, '-C', root], { stdio: 'inherit' });
unlinkSync(archivePath);
for (const name of partNames) unlinkSync(path.join(root, name));
console.log('SHADOW DUEL 1.3.0 source extracted successfully.');
