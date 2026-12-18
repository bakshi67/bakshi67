import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..', '..');
const fontDir = path.join(rootDir, 'node_modules', '@fontsource', 'jetbrains-mono', 'files');

let regularBuf;
let boldBuf;

async function loadFonts() {
  if (!regularBuf) {
    regularBuf = await fs.readFile(path.join(fontDir, 'jetbrains-mono-latin-400-normal.woff2'));
    boldBuf = await fs.readFile(path.join(fontDir, 'jetbrains-mono-latin-700-normal.woff2'));
  }
}

export async function buildEmbeddedFontCss(textSamples, { bold = true } = {}) {
  await loadFonts();
  const uniqueChars = [...new Set((' ' + textSamples.join('')).split(''))].join('');
  const regSubset = await subsetFont(regularBuf, uniqueChars, { targetFormat: 'woff2' });
  let css = `@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:400;src:url(data:font/woff2;base64,${regSubset.toString('base64')}) format('woff2');}`;
  if (bold) {
    const boldSubset = await subsetFont(boldBuf, uniqueChars, { targetFormat: 'woff2' });
    css += `@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:700;src:url(data:font/woff2;base64,${boldSubset.toString('base64')}) format('woff2');}`;
  }
  return css;
}
