import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { catalogSchema } from '../shared/catalog.ts';
import { antipatternCatalogSchema } from '../shared/antipattern.ts';
import { buildPlaytestSkill } from '../src/catalog/playtest-skill.ts';

// @spec spec/feature/playtest-review-skill.md
const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');
const [catalog, antipatterns, policy, antipatternOverview] = await Promise.all([
  read('data/catalog.json').then(text => catalogSchema.parse(JSON.parse(text))),
  read('data/antipatterns.json').then(text => antipatternCatalogSchema.parse(JSON.parse(text))),
  read('quality/assessment-policy.md'),
  read('quality/antipatterns.md'),
]);
if (!antipatternOverview.split(/\r?\n/).includes('版: ' + antipatterns.version)) {
  throw new Error('quality/antipatterns.md and data/antipatterns.json disagree; run npm run catalog:docs');
}

const files = buildPlaytestSkill(catalog, antipatterns, policy);
const output = new URL('skills/elegantia-playtest-review/', root);
await mkdir(new URL('references/', output), { recursive: true });
// The manifest is written last so a partially updated bundle fails checksum verification.
for (const [path, text] of Object.entries(files)) {
  await writeFile(new URL(path, output), text, 'utf8');
}
process.stdout.write('Elegantia playtest review skill generated for ' + catalog.version + '\n');
