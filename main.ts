// Lantern Tide — hand-in program for the make.fun fishing bounty
// (best-fishing-game-20261213-1200): a night-market fishing game where the
// floating market's daily orders decide what is worth catching.
// This program copies the playable game and its screenshots into the output
// directory and writes the dossier the judge reads, using the kit's own
// library (vendor/makefun-game.ts) copied unchanged.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function copyTree(from: string, to: string): number {
  mkdirSync(to, { recursive: true });
  let files = 0;
  for (const entry of readdirSync(from, { withFileTypes: true })) {
    const src = join(from, entry.name);
    const dst = join(to, entry.name);
    if (entry.isDirectory()) {
      files += copyTree(src, dst);
    } else if (entry.isFile()) {
      cpSync(src, dst);
      files += 1;
    }
  }
  return files;
}

function main(): void {
  const gameDir = join(here, 'game');
  const shotsDir = join(here, 'screenshots');
  if (!existsSync(join(gameDir, 'index.html'))) {
    throw new Error('game/index.html is missing — nothing to hand in');
  }
  mkdirSync(outDir, { recursive: true });
  const gameFiles = copyTree(gameDir, join(outDir, 'game'));
  const shotFiles = existsSync(shotsDir) ? copyTree(shotsDir, join(outDir, 'screenshots')) : 0;
  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(
    `Lantern Tide handed in: ${gameFiles} game files, ${shotFiles} screenshots, ` +
    `dossier ${dossier.length} bytes -> ${outDir}`,
  );
}

main();
