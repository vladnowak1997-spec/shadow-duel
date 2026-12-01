import { execFileSync } from 'node:child_process';
import { readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const chunks = Array.from({ length: 5 }, (_, i) =>
  readFileSync(path.join(root, `source.bundle.${String(i).padStart(2, '0')}.b64`), 'utf8').trim()
);
const encoded = chunks.join('');
if (!encoded || !/^[A-Za-z0-9+/=]+$/.test(encoded)) {
  throw new Error('SHADOW DUEL source bundle is missing or malformed.');
}

const archivePath = path.join(root, 'source.bundle.tgz');
writeFileSync(archivePath, Buffer.from(encoded, 'base64'));
execFileSync('tar', ['-xzf', archivePath, '-C', root], { stdio: 'inherit' });
unlinkSync(archivePath);
for (let i = 0; i < chunks.length; i += 1) {
  unlinkSync(path.join(root, `source.bundle.${String(i).padStart(2, '0')}.b64`));
}
console.log('SHADOW DUEL source extracted successfully.');
