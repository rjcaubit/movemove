import { copyFile, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const modelDirectory = 'public/models';
const modelFile = join(modelDirectory, 'pose_landmarker_lite.task');
const modelUrl = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
const modelSha256 = '59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a';
function verifyModel(bytes) {
  if (createHash('sha256').update(bytes).digest('hex') !== modelSha256) {
    throw new Error('Pose model hash mismatch. Verify the model source before replacing it.');
  }
}

async function prepareModel(download) {
  try {
    verifyModel(await readFile(modelFile));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    if (!download) throw new Error('Pose model missing. Run npm run setup.');
    const response = await fetch(modelUrl, { signal: AbortSignal.timeout(30_000) });
    if (!response.ok) throw new Error(`Pose model download failed (${response.status}).`);
    const bytes = Buffer.from(await response.arrayBuffer());
    verifyModel(bytes);
    await mkdir(modelDirectory, { recursive: true });
    const pending = modelFile + '.' + process.pid + '.tmp';
    try {
      await writeFile(pending, bytes, { flag: 'wx' });
      await rename(pending, modelFile);
    } finally {
      await rm(pending, { force: true });
    }
  }
}

async function copyWasm() {
  const output = 'public/wasm';
  await mkdir(output, { recursive: true });
  await Promise.all(['', '_module', '_nosimd'].flatMap(flavor =>
    ['js', 'wasm'].map(extension => {
      const name = `vision_wasm${flavor}_internal.${extension}`;
      return copyFile(join('node_modules', '@mediapipe', 'tasks-vision', 'wasm', name), join(output, name));
    })));
}

const command = process.argv[2];
if (command === 'download-model') {
  await prepareModel(true);
} else if (command === 'copy-wasm') {
  await copyWasm();
} else if (command === 'setup') {
  await prepareModel(true);
  await copyWasm();
} else {
  await prepareModel(false);
  await copyWasm();
}
