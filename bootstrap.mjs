import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const partNames = Array.from({ length: 17 }, (_, i) =>
  `payload-v4-${String(i).padStart(2, '0')}.b64`
);
const encoded = partNames
  .map((name) => readFileSync(path.join(root, name), 'utf8').trim())
  .join('');
if (encoded.length !== 48284 || !/^[A-Za-z0-9+/=]+$/.test(encoded)) {
  throw new Error('SHADOW DUEL 4.0 source bundle is missing or malformed.');
}

const archive = Buffer.from(encoded, 'base64');
const digest = createHash('sha256').update(archive).digest('hex');
if (digest !== '901de6348d7fec6312c29597acc7c6c9c4877cec05f269d4dec62cab3eafaff8') {
  throw new Error(`SHADOW DUEL 4.0 bundle checksum mismatch: ${digest}`);
}

const archivePath = path.join(root, 'source-v4.tgz');
writeFileSync(archivePath, archive);
execFileSync('tar', ['-xzf', archivePath, '-C', root], { stdio: 'inherit' });
unlinkSync(archivePath);
for (const name of partNames) unlinkSync(path.join(root, name));
console.log('SHADOW DUEL 4.0 source extracted and checksum verified.');
