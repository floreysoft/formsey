// Replaces the installed @floreysoft/* packages with links to a checkout of
// floreysoft-components next to this repository, to work on both at once:
//
//   npm run link:components
//
// The components have to be compiled there first and after every change (run
// `npm run watch` in that repository). `npm install` brings back the
// published versions.
import { existsSync, readdirSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const components = join(root, '..', 'floreysoft-components', 'packages');
const scope = join(root, 'node_modules', '@floreysoft');

if (!existsSync(components)) {
  console.error(`Cannot find ${components}. Clone floreysoft-components next to this repository first.`);
  process.exit(1);
}
for (const folder of readdirSync(components)) {
  const manifest = join(components, folder, 'package.json');
  if (!existsSync(manifest)) continue;
  const name = JSON.parse(readFileSync(manifest, 'utf8')).name.split('/')[1];
  const target = join(scope, name);
  // Only replaces what Formsey uses. Removing a link does not touch its target
  if (existsSync(target)) {
    rmSync(target, { recursive: true, force: true });
    symlinkSync(join(components, folder), target, 'junction');
    console.log(`@floreysoft/${name} -> ${join(components, folder)}`);
  }
}
