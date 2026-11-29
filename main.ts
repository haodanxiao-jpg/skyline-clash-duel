// Skyline Clash — hand-in program (Node 22, standard library only).
//
// Running this file delivers the entry: it copies game/ and screenshots/
// from beside itself into the output directory (MAKEFUN_OUTPUT_DIR, or
// /output inside the grader) and writes dossier.json there with the
// vendored make.fun library. After the dossier is safely written it
// runs a build self-check of its own: an inventory of everything being
// handed in, with problems reported on stderr and a non-zero exit.

import {
  cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync,
  writeFileSync,
} from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function deliver(): boolean {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  if (existsSync(join(repoRoot, 'screenshots'))) {
    cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
  }
  try {
    writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, CAPS));
    return true;
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`main.ts: the dossier was refused: ${err.message}`);
    return false;
  }
}

// ---- build self-check -------------------------------------------------
// An inventory of the hand-in taken from the output directory itself:
// every game file with its size (and line count for text files), every
// screenshot with its size and image format read from its magic bytes,
// and a list of anything that is missing or malformed. The report is
// written to selfcheck.json in the output directory; it is built from
// sorted listings only, so two runs write the same bytes.

const TEXT_EXTENSIONS = new Set(['.html', '.js', '.mjs', '.css', '.json', '.ts', '.txt', '.md']);

interface GameEntry { path: string; bytes: number; lines: number | null }
interface ShotEntry { name: string; bytes: number; format: string }

function extensionOf(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot < 0 ? '' : name.slice(dot).toLowerCase();
}

function countLines(path: string): number {
  const text = readFileSync(path, 'utf8');
  if (text.length === 0) return 0;
  const breaks = text.split('\n').length - 1;
  return text.endsWith('\n') ? breaks : breaks + 1;
}

function inventoryGame(dir: string): GameEntry[] {
  const entries: GameEntry[] = [];
  const walk = (current: string) => {
    for (const item of readdirSync(current, { withFileTypes: true })) {
      const full = join(current, item.name);
      if (item.isDirectory()) walk(full);
      else if (item.isFile()) {
        entries.push({
          path: relative(dir, full).split('\\').join('/'),
          bytes: lstatSync(full).size,
          lines: TEXT_EXTENSIONS.has(extensionOf(item.name)) ? countLines(full) : null,
        });
      }
    }
  };
  walk(dir);
  entries.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  return entries;
}

function imageFormat(path: string): string {
  const head = readFileSync(path).subarray(0, 8);
  if (head.length >= 3 && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return 'jpeg';
  const pngMagic = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (head.length >= 8 && pngMagic.every((byte, i) => head[i] === byte)) return 'png';
  return 'unknown';
}

function inventoryScreenshots(dir: string): ShotEntry[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((item) => item.isFile() && !item.name.startsWith('.'))
    .map((item) => ({
      name: item.name,
      bytes: lstatSync(join(dir, item.name)).size,
      format: imageFormat(join(dir, item.name)),
    }))
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}

function runSelfCheck(): number {
  const gameDir = join(outputDir, 'game');
  const shotsDir = join(outputDir, 'screenshots');
  const gameFiles = inventoryGame(gameDir);
  const screenshots = inventoryScreenshots(shotsDir);
  const problems: string[] = [];

  if (!gameFiles.some((entry) => entry.path === 'index.html')) {
    problems.push('game/index.html is missing from the hand-in');
  }
  if (!existsSync(join(outputDir, 'dossier.json'))) {
    problems.push('dossier.json was not written to the output directory');
  }
  if (screenshots.length === 0) problems.push('screenshots/ holds no image');
  if (screenshots.length > 4) problems.push(`screenshots/ holds ${screenshots.length} images (max 4)`);
  for (const shot of screenshots) {
    if (shot.format === 'unknown') problems.push(`screenshots/${shot.name} is neither PNG nor JPEG`);
    if (shot.bytes > 262144) problems.push(`screenshots/${shot.name} is ${shot.bytes} bytes (max 262144)`);
  }

  const gameBytes = gameFiles.reduce((sum, entry) => sum + entry.bytes, 0);
  const report = {
    gameFiles,
    gameTotals: { files: gameFiles.length, bytes: gameBytes },
    screenshots,
    problems,
  };
  writeFileSync(join(outputDir, 'selfcheck.json'), `${JSON.stringify(report, null, 2)}\n`);

  console.log(
    `self-check: ${gameFiles.length} game files, ${gameBytes} bytes; `
    + `${screenshots.length} screenshots (${screenshots.map((s) => s.format).join(', ') || 'none'}); `
    + `${problems.length} problem(s)`,
  );
  for (const problem of problems) console.error(`self-check: PROBLEM: ${problem}`);
  return problems.length;
}

// ---- the hand-in ------------------------------------------------------

const dossierWritten = deliver();
if (!dossierWritten) {
  process.exitCode = 1;
} else if (runSelfCheck() > 0) {
  process.exitCode = 1;
}
