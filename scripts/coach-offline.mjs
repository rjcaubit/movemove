import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { createHash } from 'node:crypto';

const root = 'dist';
const workerPath = join(root, 'sw.js');
const worker = await readFile(workerPath, 'utf8');
const hash = createHash('sha256').update(worker);
const files = [];
const packs = { camera: [], avatar: [] };

async function walk(dir) {
  const entries = (await readdir(dir, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      await walk(path);
      continue;
    }
    if (['sw.js', 'offline-manifest.json', '.DS_Store'].includes(entry.name) || entry.name.endsWith('.map')) continue;
    const url = '/' + relative(root, path).split(sep).map(encodeURIComponent).join('/');
    if (/^\/(voice|data|assets\/(audio|sprites))\//.test(url)) continue;
    const bytes = await readFile(path);
    hash.update(url).update(bytes);

    const pack = /^\/avatars\/|^\/assets\/anatomical-avatar-/.test(url) ? 'avatar'
      : /^\/(models|wasm)\/|^\/assets\/live-camera-/.test(url) ? 'camera' : null;

    if (pack) packs[pack].push({ url, bytes: bytes.length });
    else files.push(url === '/index.html' ? '/' : url === '/app/index.html' ? '/app/' : url);
  }
}

await walk(root);
if (!packs.avatar.some(asset => asset.url.startsWith('/avatars/'))) packs.avatar = [];
hash.update(JSON.stringify({ files, packs }));
const version = hash.digest('hex').slice(0, 20);
await writeFile(join(root, 'offline-manifest.json'), JSON.stringify({ version, files, packs }));
await writeFile(workerPath, worker.replace("'__MOVEMOVE_BUILD_VERSION__'", JSON.stringify(version)));
console.log(`Offline: ${files.length} recursos essenciais e ${Object.keys(packs).length} pacotes (${version})`);
