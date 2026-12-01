// Neon Harvest — the hand-in program (Node 22, standard library only).
// It copies this repository's game/ and screenshots/ to /output and writes
// /output/dossier.json with the kit's vendored library, exactly as the
// grader expects: the same bytes on every run, no network, no surprises.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, lstatSync, mkdirSync, openSync, closeSync, readSync, readdirSync, writeFileSync } from 'node:fs';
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

// The caps the gate enforces (see the kit's RULES.txt): dossier text at most
// 160 KiB, at most 4 screenshots of 256 KiB each, game/ at most 993 entries
// and 48 MiB, paths at most 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`wrote ${join(out, 'dossier.json')}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  for (const line of listRefusals(out)) console.error(`  ${line}`);
  process.exitCode = 1;
}

// A compact re-check of the same caps buildDossier enforces, so a local run
// prints every refusal at once instead of only the first one it meets.
function listRefusals(dir: string): string[] {
  const found: string[] = [];
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');
  let entries = 0;
  let bytes = 0;
  const walk = (path: string, rel: string) => {
    for (const e of readdirSync(path, { withFileTypes: true })) {
      const p = rel === '' ? e.name : `${rel}/${e.name}`;
      entries++;
      const full = join(path, e.name);
      const st = lstatSync(full);
      if (st.isDirectory()) walk(full, p);
      else if (st.isFile()) bytes += st.size;
      else found.push(`game/${p} is a symbolic link or special file`);
      if (Buffer.byteLength(p) > 1000) found.push(`game/${p} is over 1000 bytes as a path`);
    }
  };
  try {
    walk(gameDir, '');
  } catch {
    found.push('game/ is missing or not readable');
  }
  if (entries > 993) found.push(`game/ has ${entries} files and directories (max 993)`);
  if (bytes > 50331648) found.push(`game/ is ${bytes} bytes (max 50331648)`);
  const indexBytes = (() => {
    try { return lstatSync(join(gameDir, 'index.html')).size; } catch { return -1; }
  })();
  if (indexBytes === -1) found.push('game/index.html is missing');
  else if (indexBytes > 1048576) found.push(`game/index.html is ${indexBytes} bytes (max 1048576)`);

  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  let shots: string[] = [];
  try {
    shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
  } catch {
    found.push('screenshots/ is missing or not readable');
  }
  if (shots.length === 0) found.push('screenshots/ holds no image');
  if (shots.length > 4) found.push(`screenshots/ has ${shots.length} files (max 4)`);
  for (const name of shots) {
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      found.push(`screenshots/${name}: bad name (letters, digits and . _ -, not starting with . or -)`);
    }
    const full = join(shotsDir, name);
    if (lstatSync(full).size > 262144) found.push(`screenshots/${name} is over 256 KiB`);
    const head = Buffer.alloc(8);
    const fd = openSync(full, 'r');
    try { readSync(fd, head, 0, 8, 0); } finally { closeSync(fd); }
    if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
      found.push(`screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  return found;
}
