// Aurora Valley Ring Run — hand-in program for make.fun best-flight-game-20261126-0057.
// Copies game/ and screenshots/ from this repository into /output (or the directory
// named by MAKEFUN_OUTPUT_DIR when run outside the grader) and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts, exactly as the
// kit's library writes it. Run twice, it writes the same bytes twice.
//
// The game itself is a small original 2D chase-view flight game: the Kestrel K-2
// flies a seeded course through eight glowing rings over a procedural dawn valley,
// with a HUD (altitude, speed, heading, throttle, fuel, rings, score, time),
// WebAudio engine/wind/chime sounds, a win screen (all rings, or a runway landing
// with at least four rings) and a crash screen (terrain or fuel-out). No network
// requests, no vendored libraries, no assets outside game/.
// Run it with the Node on this machine (v24, type stripping): node main.ts
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR
  ? resolve(process.env.MAKEFUN_OUTPUT_DIR)
  : '/output';

if (outDir === '/' || outDir === '') {
  throw new Error('refusing to use an unsafe output directory');
}

mkdirSync(outDir, { recursive: true });
for (const name of ['game', 'screenshots', 'dossier.json']) {
  const target = join(outDir, name);
  if (existsSync(target)) rmSync(target, { recursive: true, force: true });
}
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log('wrote ' + join(outDir, 'dossier.json') + ' (' + dossier.length + ' bytes)');
