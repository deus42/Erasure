import fs from 'node:fs/promises';
import path from 'node:path';

const outputPath = path.resolve(
  import.meta.dirname,
  '..',
  '..',
  'art',
  'painterly',
  'level0',
  'level0-building-footprints.json'
);

const footprints = {
  block_1_1: { widthTiles: 16, depthTiles: 12 },
  block_1_2: { widthTiles: 29, depthTiles: 12 },
  block_1_3: { widthTiles: 29, depthTiles: 12 },
  block_2_1: { widthTiles: 16, depthTiles: 18 },
  block_2_2: { widthTiles: 29, depthTiles: 18 },
  block_2_3: { widthTiles: 29, depthTiles: 18 },
  block_3_1: { widthTiles: 16, depthTiles: 18 },
  block_3_2: { widthTiles: 29, depthTiles: 18 },
  block_3_3: { widthTiles: 29, depthTiles: 18 },
};

await fs.writeFile(outputPath, `${JSON.stringify(footprints, null, 2)}\n`, 'utf8');
console.log(`[level0-art] Exported ${Object.keys(footprints).length} runtime footprints`);
