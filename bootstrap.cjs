'use strict';

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { brotliDecompressSync } = require('node:zlib');
const { execFileSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');

const root = __dirname;
const expectedSha256 = 'd96b57f9b8da3644abe3f194551e60a4d6e3f9f6d38b5ed906a2707a6e5153f7';
const partDir = path.join(root, 'runtime-v5');
const partCount = 9;
const encoded = Array.from({ length: partCount }, (_, index) => {
  const name = `part-${String(index).padStart(2, '0')}.b64`;
  const file = path.join(partDir, name);
  if (!fs.existsSync(file)) throw new Error(`Missing SHADOW DUEL runtime segment: ${name}`);
  return fs.readFileSync(file, 'utf8').trim();
}).join('');

const compressed = Buffer.from(encoded, 'base64');
const actualSha256 = crypto.createHash('sha256').update(compressed).digest('hex');
if (actualSha256 !== expectedSha256) {
  throw new Error(`SHADOW DUEL runtime checksum mismatch: ${actualSha256}`);
}

const tarBytes = brotliDecompressSync(compressed);
const tarPath = path.join(os.tmpdir(), `shadow-duel-5.0-${process.pid}.tar`);
try {
  fs.writeFileSync(tarPath, tarBytes);
  execFileSync('tar', ['-xf', tarPath, '-C', root], { stdio: 'inherit' });
} finally {
  try { fs.unlinkSync(tarPath); } catch {}
}

const serverPath = path.join(root, 'src', 'server.js');
if (!fs.existsSync(serverPath)) throw new Error('SHADOW DUEL source extraction failed: src/server.js not found');
import(pathToFileURL(serverPath).href).catch(error => {
  console.error('SHADOW DUEL server failed to start:', error);
  process.exitCode = 1;
});
