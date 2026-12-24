// Saltwind Vale hand-in program (Node 22, standard library only).
// Copies game/ to the output directory, materialises the four screenshots
// (stored in the repository as single-line base64 text twins so the repo
// stays text-only, decoded here back to JPEG), and writes dossier.json with
// the vendored make.fun library. Runs are deterministic: same input tree,
// byte-identical output tree.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty; only text_max_bytes shapes dossier bytes,
// the rest refuse an entry the gate would refuse anyway.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyGameTree(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoDir, 'game'), join(outputDir, 'game'), { recursive: true });
}

// Screenshots live in screenshots/ as "<name>.jpg" plus a "<name>.jpg.b64"
// twin holding the same bytes as one line of base64. The output receives
// only the decoded JPEGs, in name order, so the dossier sees 3-4 images.
function materialiseScreenshots(): string[] {
  const sourceDir = join(repoDir, 'screenshots');
  const targetDir = join(outputDir, 'screenshots');
  mkdirSync(targetDir, { recursive: true });
  const written: string[] = [];
  if (!existsSync(sourceDir)) return written;
  const twins = readdirSync(sourceDir)
    .filter((name) => name.endsWith('.jpg.b64'))
    .sort();
  for (const twin of twins) {
    const imageName = twin.slice(0, -'.b64'.length);
    const encoded = readFileSync(join(sourceDir, twin), 'utf8').trim();
    writeFileSync(join(targetDir, imageName), Buffer.from(encoded, 'base64'));
    written.push(imageName);
  }
  // Fall back to plain JPEGs if a checkout has no base64 twins.
  if (written.length === 0) {
    for (const name of readdirSync(sourceDir).filter((n) => n.endsWith('.jpg')).sort()) {
      cpSync(join(sourceDir, name), join(targetDir, name));
      written.push(name);
    }
  }
  return written;
}

copyGameTree();
const screenshots = materialiseScreenshots();
try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`Saltwind Vale: wrote game/, ${screenshots.length} screenshots (${screenshots.join(', ')}) and dossier.json (${dossier.length} bytes) to ${outputDir}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`Saltwind Vale: dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
