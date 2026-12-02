import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, extname } from 'node:path';
import sharp from 'sharp';

let before = 0;
let after = 0;
async function compressDirectory(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = join(directory, entry.name);
    if (entry.isDirectory()) {
      await compressDirectory(file);
      continue;
    }
    const extension = extname(file).toLowerCase();
    if (!['.jpg', '.jpeg', '.png', '.webp'].includes(extension)) continue;
    const original = await readFile(file);
    const pipeline = sharp(original).rotate().resize({
      width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true,
    });
    if (extension === '.png') pipeline.png({ palette: true, quality: 90, effort: 6 });
    else if (extension === '.webp') pipeline.webp({ quality: 77, effort: 5 });
    else pipeline.jpeg({ quality: 82, mozjpeg: true });
    const compressed = await pipeline.toBuffer();
    if (compressed.length < original.length) await writeFile(file, compressed);
    before += original.length;
    after += Math.min(original.length, compressed.length);
  }
}
await compressDirectory('dist');
console.log(`Storefront raster images: ${before} bytes → ${after} bytes`);
