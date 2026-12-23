// Creates packages/formsey-fields-icon/tabler.js, the icons offered by the
// field type `icon`, from the outline icons of Tabler (https://tabler.io/icons):
//
//   node scripts/icons.mjs
//
// The file is committed. Run the script again after changing VERSION or GROUPS.
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const VERSION = '3.61.0';

/** The groups of the popup with the categories of Tabler they consist of. */
const GROUPS = {
  general: ['System', 'Extensions', 'Badges', 'Logic', 'Gestures'],
  people: ['Communication', 'Mood', 'Health', 'Gender'],
  documents: ['Document', 'Text'],
  arrows: ['Arrows'],
  media: ['Design', 'Media', 'Photography', 'Shapes'],
  technology: ['Devices', 'Computers', 'Electrical', 'Development', 'Database', 'Version control'],
  business: ['E-commerce', 'Currencies', 'Charts'],
  travel: ['Map', 'Vehicles', 'Buildings', 'Sport', 'Games'],
  nature: ['Nature', 'Animals', 'Weather', 'Food'],
  symbols: ['Symbols', 'Math', 'Letters', 'Numbers', 'Zodiac', 'Laundry'],
  brands: ['Brand']
};

/** Icons with large filled parts: they cannot be drawn with lines only. */
const FILLED = /^(percentage-\d+|stack-(back|backward|forward|front|middle)|transform-point-(top|bottom)-(left|right)|brand-parsinta)$/;

const folder = join(dirname(fileURLToPath(import.meta.url)), '..', 'packages', 'formsey-fields-icon');
const load = async file => {
  const response = await fetch(`https://unpkg.com/@tabler/icons@${VERSION}/${file}`);
  if (!response.ok) throw new Error(`${file}: ${response.status}`);
  return response;
};
const [icons, nodes, license] = await Promise.all([
  load('icons.json').then(response => response.json()),
  load('tabler-nodes-outline.json').then(response => response.json()),
  load('LICENSE').then(response => response.text())
]);

// Simple icons first, then their variants like "bell-off"
const compare = ([a], [b]) => a.split('-').length - b.split('-').length || a.localeCompare(b, 'en', { numeric: true });
const lines = [];
let count = 0;
for (const [group, categories] of Object.entries(GROUPS)) {
  lines.push('#' + group);
  for (const category of categories) {
    for (const [name, icon] of Object.entries(icons).sort(compare)) {
      if (icon.category !== category || !nodes[name] || FILLED.test(name)) continue;
      const path = nodes[name].map(([element, { d }]) => {
        // Joined to one path, each part has to start with an absolute position
        if (element !== 'path' || !/^M[-\d.a-zA-Z ,]+$/.test(d)) throw new Error(`${name}: unexpected drawing`);
        return d;
      }).join('');
      const words = name.split('-');
      const tags = [...new Set([...icon.tags || [], category].filter(tag => typeof tag !== 'object').map(tag => String(tag).toLowerCase().replace(/[|,\r\n]/g, ' ').trim()))].filter(tag => tag && tag !== name && !words.includes(tag));
      lines.push([name, tags.join(','), path].join('|'));
      count++;
    }
  }
}
const missing = new Set(Object.values(icons).map(icon => icon.category).filter(category => !Object.values(GROUPS).flat().includes(category)));
if (missing.size) console.warn('Categories without a group:', [...missing]);

writeFileSync(join(folder, 'tabler.js'), `/*! Created by scripts/icons.mjs from Tabler Icons ${VERSION}, https://tabler.io/icons

${license.trim()}
*/
export default ${JSON.stringify(lines.join('\n'))}
`);
console.log(`${count} icons`);
