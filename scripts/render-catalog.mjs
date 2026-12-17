import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { criterionIdPattern } from '../shared/criterion-identity.ts';
import { catalogSchema } from '../shared/catalog.ts';
import { antipatternDirectory, okfFields as fields, parseOkfDocument, safeName } from './okf-document.mjs';
import { assertRelativeLinksResolve } from './okf-links.mjs';
import { assertShosaDefinition, shosaCategoryId } from './okf-shosa.mjs';
const root = new URL('../', import.meta.url);
const metadata = JSON.parse(await readFile(new URL('config/catalog.json', root), 'utf8'));
const source = new URL('quality/items/', root);
const expectedDirectories = new Set(metadata.categories.map(category => safeName(category.id + '-' + category.name)));
for (const entry of await readdir(source, { withFileTypes: true })) {
  // Antipatterns share the OKF layout but are compiled by render-antipatterns.mjs, outside the criteria count.
  if (entry.name === antipatternDirectory) continue;
  if (!entry.isDirectory() || !expectedDirectories.has(entry.name)) throw new Error('Unknown category directory: ' + entry.name);
}
const files = [];
for (const category of metadata.categories) {
  const directory = safeName(category.id + '-' + category.name);
  for (const file of (await readdir(new URL(encodeURIComponent(directory) + '/', source))).sort()) {
    if (file.endsWith('.md')) files.push({ directory, file, category });
  }
}
const items = [];
const documentPaths = new Map();
const policy = await readFile(new URL('quality/assessment-policy.md', root), 'utf8');
for (const { directory, file, category } of files) {
  const documentUrl = new URL(encodeURIComponent(directory) + '/' + encodeURIComponent(file), source);
  const raw = await readFile(documentUrl, 'utf8');
  await assertRelativeLinksResolve(raw, documentUrl, file);
  const { front, sections } = parseOkfDocument(raw, file); const extension = front['x-elegantia'];
  if (front.type !== 'feature' || front.service !== 'elegantia' || !extension ||
      !criterionIdPattern.test(extension.id) || typeof front.title !== 'string' ||
      extension.category !== category.id || extension.id[0] !== category.id ||
      file !== extension.id + '-' + safeName(front.title) + '.md' ||
      !Array.isArray(front.tags) || !front.tags.includes('quality') || !front.tags.includes(category.id) ||
      !Number.isSafeInteger(extension.revision) || extension.revision < 1) throw new Error(file + ': invalid OKF metadata');
  if (category.id === shosaCategoryId) await assertShosaDefinition(extension.shosa, sections.requiredCriteria, root, file);
  // Section keys keep the OKF heading order so the catalog fingerprint is unchanged.
  const item = { id: extension.id, categoryId: extension.category, revision: extension.revision, ...sections };
  documentPaths.set(item.id, 'quality/items/' + directory + '/' + file);
  items.push(item);
}
if (new Set(items.map(item => item.id)).size !== items.length) throw new Error('Duplicate criterion IDs');
for (const category of metadata.categories)
  if (items.filter(item => item.categoryId === category.id).length !== category.count) throw new Error('Category count mismatch: ' + category.id);
if (items.some(item => !metadata.categories.some(category => category.id === item.categoryId))) throw new Error('Unknown category');
const order = new Map(metadata.categories.map((category, index) => [category.id, index]));
items.sort((a, b) => order.get(a.categoryId) - order.get(b.categoryId) || a.id.localeCompare(b.id));
const fingerprint = createHash('sha256').update(JSON.stringify({ metadata, items, policy })).digest('hex').slice(0, 12);
// Location is presentation metadata: a rename must not invalidate evidence for unchanged criteria.
const catalog = { schemaVersion: 1, ...metadata, version: metadata.version + '+' + fingerprint,
  items: items.map(item => ({ ...item, documentPath: documentPaths.get(item.id) })) };
catalogSchema.parse(catalog);
const index = ['# Elegantia 品質基準', '', '個別OKF Markdownが正本です。JSONとこの総覧は生成物です。', '', '基準版: ' + catalog.version, ''];
index.push('[共通の評価条件・数値案](assessment-policy.md)', '', '[アンチパターン](antipatterns.md)', '');
const overview = [...index, policy.replace(/^---[\s\S]*?---\s*/, ''), ''];
for (const category of metadata.categories) {
  index.push('## ' + category.name, '');
  overview.push('## ' + category.name, '');
  for (const item of items.filter(item => item.categoryId === category.id)) {
    const link = documentPaths.get(item.id).slice('quality/'.length).split('/').map(part => encodeURIComponent(part).replace(/[()]/g, c => '%' + c.charCodeAt(0).toString(16))).join('/');
    index.push('- [' + item.id + ' ' + item.title + '](' + link + ')');
    overview.push('### ' + item.id + ' ' + item.title, '');
    for (const [label, key] of fields) overview.push('#### ' + label, '', item[key], '');
  }
  index.push('');
}
await mkdir(new URL('data/', root), { recursive: true });
await writeFile(new URL('data/catalog.json', root), JSON.stringify(catalog, null, 2) + '\n', 'utf8');
await writeFile(new URL('quality/index.md', root), index.join('\n').trimEnd() + '\n', 'utf8');
await writeFile(new URL('quality/catalog.md', root), overview.join('\n').trimEnd() + '\n', 'utf8');
process.stdout.write(items.length + ' OKF criteria compiled; version ' + catalog.version + '\n');
