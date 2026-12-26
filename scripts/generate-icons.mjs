import { Resvg } from '@resvg/resvg-js';
import { readFile, writeFile } from 'node:fs/promises';

const assets = new URL('../assets/', import.meta.url);
const source = await readFile(new URL('dayfold.svg', assets), 'utf8');

// d 的重心偏下，按视觉中心对齐。Android 自适应图标为系统裁切预留更宽的边距。
const center = { x: 626, y: 662 };
async function render(name, pixels, frame, background) {
  const bounds = [center.x - frame / 2, center.y - frame / 2, frame, frame];
  const svg = source.replace(/viewBox="[^"]+"/, 'viewBox="' + bounds.join(' ') + '"');
  const icon = new Resvg(svg, {
    fitTo: { mode: 'width', value: pixels },
    background,
    font: { loadSystemFonts: false },
  }).render();
  await writeFile(new URL(name, assets), icon.asPng());
}

await render('icon.png', 1024, 1366, '#fff');
await render('android-icon-foreground.png', 1024, 2048);
await render('favicon.png', 64, 1254, '#fff');
