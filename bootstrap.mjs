import { execFileSync } from 'node:child_process';
import { readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const partNames = [
  'source.bundle.00.b64',
  'source.bundle.01.00.b64',
  'source.bundle.01.01.part0.b64',
  'source.bundle.01.01.part1.b64',
  'source.bundle.01.01.part2.b64',
  'source.bundle.01.01.part3.b64',
  'source.bundle.01.01.part4.b64',
  'source.bundle.01.02.b64',
  'source.bundle.01.03.b64',
  'source.bundle.01.04.b64',
  'source.bundle.02.b64',
  'source.bundle.03.b64',
  'source.bundle.04.part0.b64',
  'source.bundle.04.part1.b64',
  'source.bundle.04.part2.b64',
  'source.bundle.04.part3.b64',
  'source.bundle.04.part4.b64',
];
const encoded = partNames
  .map((name) => readFileSync(path.join(root, name), 'utf8').trim())
  .join('');
if (!encoded || !/^[A-Za-z0-9+/=]+$/.test(encoded)) {
  throw new Error('SHADOW DUEL source bundle is missing or malformed.');
}

const archivePath = path.join(root, 'source.bundle.tgz');
writeFileSync(archivePath, Buffer.from(encoded, 'base64'));
execFileSync('tar', ['-xzf', archivePath, '-C', root], { stdio: 'inherit' });
unlinkSync(archivePath);
for (const name of [...partNames, 'source.bundle.01.01.b64', 'source.bundle.04.b64']) {
  unlinkSync(path.join(root, name));
}
console.log('SHADOW DUEL source extracted successfully.');
