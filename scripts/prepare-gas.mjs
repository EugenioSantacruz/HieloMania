import { copyFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const distDir = 'dist';
const gasSrcDir = 'gas';
const outDir = 'gas-dist';

if (!existsSync(outDir)) {
  mkdirSync(outDir, { recursive: true });
}

const builtHtml = join(distDir, 'index.html');
if (!existsSync(builtHtml)) {
  console.error('No se encontró dist/index.html. Ejecutá "npm run build" primero.');
  process.exit(1);
}

copyFileSync(builtHtml, join(outDir, 'index.html'));

if (existsSync(gasSrcDir)) {
  for (const file of readdirSync(gasSrcDir)) {
    copyFileSync(join(gasSrcDir, file), join(outDir, file));
  }
}

console.log('Archivos preparados en gas-dist/ para clasp push.');
