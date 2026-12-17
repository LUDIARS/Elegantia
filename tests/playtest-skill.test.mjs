import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { parse } from 'yaml';
import { catalogSchema } from '../shared/catalog.ts';
import { criterionIdSchema } from '../shared/criterion-identity.ts';
import { buildPlaytestSkill } from '../src/catalog/playtest-skill.ts';
import { assertRelativeLinksResolve } from '../scripts/okf-links.mjs';

const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');
const [catalog, antipatterns, policy] = await Promise.all([
  read('data/catalog.json').then(JSON.parse),
  read('data/antipatterns.json').then(JSON.parse),
  read('quality/assessment-policy.md'),
]);
const bundle = buildPlaytestSkill(catalog, antipatterns, policy);

test('renderer returns byte-identical output and the checked-in bundle is current', async () => {
  assert.deepEqual(buildPlaytestSkill(catalog, antipatterns, policy.replace(/\r?\n/g, '\r\n')), bundle);
  for (const [path, text] of Object.entries(bundle)) {
    const committed = await readFile(new URL('skills/elegantia-playtest-review/' + path, root));
    assert.deepEqual(committed, Buffer.from(text, 'utf8'), path);
  }
});

test('criteria contain all 338 unique items in source order with the consumer fields', () => {
  const categories = JSON.parse(bundle['references/criteria-by-category.json']);
  assert.deepEqual(Object.keys(categories), catalog.categories.map(category => category.id));
  const items = Object.values(categories).flat();
  assert.equal(catalog.items.length, 338);
  assert.equal(items.length, catalog.items.length);
  assert.equal(new Set(items.map(item => item.id)).size, catalog.items.length);
  assert.deepEqual(items.map(item => item.id), catalog.items.map(item => item.id));
  for (const { id, name, count } of catalog.categories) {
    assert.equal(categories[id].length, count);
    assert.ok(categories[id].every(item => item.categoryId === id && item.categoryName === name));
  }
  for (const [index, item] of items.entries()) {
    const source = catalog.items[index];
    assert.deepEqual(Object.keys(item), ['id', 'title', 'categoryId', 'categoryName', 'aspects', 'point', 'ux', 'required']);
    assert.deepEqual([item.title, item.point, item.ux, item.required],
      [source.title, source.implementation, source.experience, source.requiredCriteria]);
    assert.ok(item.aspects.length && item.aspects.every(aspect => ['ux', 'control', 'game'].includes(aspect)));
  }
});

test('the new criteria use the shared identity and AI experience has both review aspects', async () => {
  assert.equal(catalog.categories.length, 17);
  assert.deepEqual(catalog.categories.at(-1), { id: 'I', name: 'AI・生成体験', count: 10 });
  const aiIds = ['I01', 'I02', 'I03', 'I04', 'I05', 'I06', 'I07', 'I08', 'I09', 'I10'];
  const expectedIds = ['C31', 'C32', 'C33', 'C34', 'D21', 'D22', 'D23', 'E16', ...aiIds];
  const categories = JSON.parse(bundle['references/criteria-by-category.json']);
  assert.deepEqual(categories.I.map(item => item.id), aiIds);
  for (const item of categories.I) assert.deepEqual(item.aspects, ['ux', 'game']);

  const itemsById = new Map(catalogSchema.parse(catalog).items.map(item => [item.id, item]));
  for (const id of expectedIds) {
    const item = itemsById.get(id);
    assert.ok(item, id);
    assert.equal(item.revision, 1, id);
    const document = await read(item.documentPath);
    const link = document.match(/\[評価条件\]\(([^)]+)\)/);
    assert.ok(link, id);
    const documentUrl = new URL(item.documentPath, root);
    assert.equal(new URL(link[1], documentUrl).href, new URL('quality/assessment-policy.md', root).href, id);
  }
  assert.equal(criterionIdSchema.safeParse('I001').success, false);
});

test('manifest verifies every payload and the antipattern excerpt matches the catalog', () => {
  const manifest = JSON.parse(bundle['manifest.json']);
  assert.equal(manifest.catalogVersion, catalog.version);
  assert.equal(manifest.criteriaCount, catalog.items.length);
  const excerpt = JSON.parse(bundle['references/antipatterns.json']);
  assert.equal(excerpt.version, antipatterns.version);
  assert.equal(manifest.antipatternCount, excerpt.items.length);
  assert.equal(manifest.antipatternVersion, antipatterns.version);
  assert.deepEqual(excerpt.items, antipatterns.entries.map(({ item: { id, title, summary, detect, fix } }) =>
    ({ id, title, summary, detect, fix })));
  const files = ['SKILL.md', 'references/criteria-by-category.json', 'references/antipatterns.json'];
  assert.deepEqual(Object.keys(manifest.sha256), files);
  for (const file of files) {
    assert.equal(manifest.sha256[file], createHash('sha256').update(bundle[file], 'utf8').digest('hex'));
  }
});

test('skill frontmatter and instructions expose the review workflow', () => {
  const match = /^---\n([\s\S]+?)\n---\n/.exec(bundle['SKILL.md']);
  assert.ok(match);
  const header = parse(match[1]);
  assert.equal(header.name, 'elegantia-playtest-review');
  assert.equal(header.version, catalog.version);
  assert.ok(header.description.length > 0);
  for (const term of ['ux', 'control', 'game', 'tick', 'shot', 'マスク',
    'references/criteria-by-category.json', 'references/antipatterns.json']) {
    assert.ok(bundle['SKILL.md'].includes(term), term);
  }
});

test('the skill defines every evaluation symbol and leaves out criterion range rows', () => {
  for (const symbol of ['T', 'P', 'F', 'I', 'U', 'L', 'O', 'AV', 'R', 'N', 'V', 'H', 'S', 'E']) {
    assert.ok(bundle['SKILL.md'].includes('\n| ' + symbol + ' | '), symbol);
  }
  assert.equal(bundle['SKILL.md'].includes('| C31'), false);
  assert.ok(bundle['SKILL.md'].includes('命令文'));
});

test('criterion documents link only to files that exist', async () => {
  for (const item of catalog.items) {
    const documentUrl = new URL(item.documentPath, root);
    await assertRelativeLinksResolve(await readFile(documentUrl, 'utf8'), documentUrl, item.id);
  }
  await assert.rejects(
    assertRelativeLinksResolve('[評価条件](../missing.md)', new URL('quality/items/x.md', root), 'x'),
    /broken relative link/,
  );
});

test('a missing assessment policy section fails rather than emitting incomplete guidance', () => {
  assert.throws(() => buildPlaytestSkill(catalog, antipatterns, '# unrelated\n'), /assessment-policy\.md/);
});
