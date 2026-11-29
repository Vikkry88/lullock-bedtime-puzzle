// Lullock — the hand-in program (Node 22, standard library only).
// The game is this directory's game/ folder: plain static files a desktop
// browser loads offline (game/index.html and its ES modules, Three.js vendored
// under game/vendor/, no network request). This program copies game/ and
// screenshots/ from beside this file to /output and writes /output/dossier.json,
// the summary the judge reads, with the vendored make.fun library.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The gate's own caps: only text_max_bytes shapes the dossier's bytes; the
// others refuse an entry the gate would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files in all,
// or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, caps, err));
  process.exitCode = 1;
}

// ---- refusal report: every reason buildDossier would refuse, in plain words ----

function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  const lines: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');

  // game/: plain files and directories only, within the caps.
  const gameDir = join(dir, 'game');
  let entries = 0;
  let bytes = 0;
  const walk = (path: string, rel: string): void => {
    let items;
    try {
      items = readdirSync(path, { withFileTypes: true });
    } catch {
      lines.push(`dossier: game/${rel} cannot be read`);
      return;
    }
    for (const item of items) {
      const childRel = rel === '' ? item.name : `${rel}/${item.name}`;
      entries++;
      if (Buffer.byteLength(childRel) > caps.game_path_max_bytes) {
        lines.push(`dossier cap: game/${childRel} is a path of ${n(Buffer.byteLength(childRel))} bytes (max ${n(caps.game_path_max_bytes)})`);
      }
      const st = lstatSync(join(path, item.name));
      if (st.isDirectory()) walk(join(path, item.name), childRel);
      else if (st.isFile()) bytes += st.size;
      else lines.push(`dossier: game/${childRel} is a symbolic link or special file (game/ holds plain files and directories only)`);
    }
  };
  if (!existsSync(gameDir)) lines.push('dossier: game/ is missing or not a directory');
  else walk(gameDir, '');
  if (entries > caps.game_max_files) lines.push(`dossier cap: game/ has ${n(entries)} files and directories (max ${n(caps.game_max_files)})`);
  if (bytes > caps.game_max_bytes) lines.push(`dossier cap: game/'s files come to ${n(bytes)} bytes (max ${n(caps.game_max_bytes)})`);
  const indexPath = join(gameDir, 'index.html');
  if (!existsSync(indexPath)) lines.push('dossier: game/index.html is missing');
  else if (lstatSync(indexPath).size > 1048576) lines.push(`dossier cap: game/index.html is ${n(lstatSync(indexPath).size)} bytes (max 1,048,576)`);

  // screenshots/: 3 to 4 whole PNG or JPEG images, each within its cap.
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) {
    lines.push('dossier: screenshots/ is missing or not a directory');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) lines.push('dossier: screenshots/ holds no image');
    if (shots.length > caps.screenshots.max) lines.push(`dossier cap: screenshots/ has ${n(shots.length)} files (max ${n(caps.screenshots.max)})`);
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const shotPath = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        lines.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      const size = lstatSync(shotPath).size;
      if (size > caps.screenshots.max_bytes) lines.push(`dossier cap: screenshots/${name} is ${n(size)} bytes (max ${n(caps.screenshots.max_bytes)})`);
      const head = readFileSync(shotPath).subarray(0, 8);
      if (!head.equals(pngMagic) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        lines.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
      }
    }
  }

  if (lines.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${lines.length === 1 ? '1 reason' : `${lines.length} reasons`}):`,
    ...lines.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
