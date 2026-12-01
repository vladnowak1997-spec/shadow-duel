import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const partNames = Array.from({ length: 6 }, (_, i) =>
  `payload-v42-${String(i).padStart(2, '0')}.b64`
);
const encoded = partNames
  .map((name) => readFileSync(path.join(root, name), 'utf8').trim())
  .join('');
if (encoded.length !== 58380 || !/^[A-Za-z0-9+/=]+$/.test(encoded)) {
  throw new Error('SHADOW DUEL 4.2 source bundle is missing or malformed.');
}

const archive = Buffer.from(encoded, 'base64');
const digest = createHash('sha256').update(archive).digest('hex');
if (digest !== '9faa511e625de0238ba9ced79305c96a0418f1792d018e76e3148aa68a9bd9d7') {
  throw new Error(`SHADOW DUEL 4.2 bundle checksum mismatch: ${digest}`);
}

const archivePath = path.join(root, 'source-v42.tgz');
writeFileSync(archivePath, archive);
execFileSync('tar', ['-xzf', archivePath, '-C', root], { stdio: 'inherit' });
unlinkSync(archivePath);
for (const name of partNames) unlinkSync(path.join(root, name));
console.log('SHADOW DUEL 4.2 source extracted and checksum verified.');
