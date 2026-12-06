import { copyFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const source = resolve(root, 'node_modules/phaser/dist/phaser.min.js');
const target = resolve(root, 'vendor/phaser.min.js');

await mkdir(dirname(target), { recursive: true });
await copyFile(source, target);
console.log(`vendored phaser.min.js → ${target}`);
