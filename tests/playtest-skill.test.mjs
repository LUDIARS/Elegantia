import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { parse } from 'yaml';
import { buildPlaytestSkill } from '../src/catalog/playtest-skill.ts';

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

test('criteria contain all 320 unique items in source order with the consumer fields', () => {
  const categories = JSON.parse(bundle['references/criteria-by-category.json']);
  assert.deepEqual(Object.keys(categories), catalog.categories.map(category => category.id));
  const items = Object.values(categories).flat();
  assert.equal(items.length, 320);
  assert.equal(new Set(items.map(item => item.id)).size, 320);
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

test('manifest verifies every payload and the antipattern excerpt matches the catalog', () => {
  const manifest = JSON.parse(bundle['manifest.json']);
  assert.equal(manifest.catalogVersion, catalog.version);
  assert.equal(manifest.criteriaCount, 320);
  const excerpt = JSON.parse(bundle['references/antipatterns.json']);
  assert.equal(excerpt.version, antipatterns.version);
  assert.equal(manifest.antipatternCount, excerpt.items.length);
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

test('a missing assessment policy section fails rather than emitting incomplete guidance', () => {
  assert.throws(() => buildPlaytestSkill(catalog, antipatterns, '# unrelated\n'), /assessment-policy\.md/);
});
