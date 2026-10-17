import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { antipatternCatalogSchema, catalogAntipatternIdPattern } from '../shared/antipattern.ts';
import { antipatternDirectory, okfFields, parseOkfDocument, safeName } from './okf-document.mjs';
const root = new URL('../', import.meta.url);
const source = new URL('quality/items/' + encodeURIComponent(antipatternDirectory) + '/', root);
const entries = [];
for (const file of (await readdir(source)).sort()) {
  if (!file.endsWith('.md')) continue;
  const { front, sections } = parseOkfDocument(await readFile(new URL(encodeURIComponent(file), source), 'utf8'), file);
  const extension = front['x-elegantia'];
  if (front.type !== 'feature' || front.service !== 'elegantia' || front.domain !== 'antipattern' || !extension ||
      extension.category !== 'AP' || !catalogAntipatternIdPattern.test(extension.id) ||
      file !== extension.id + '-' + safeName(front.title) + '.md' ||
      !Number.isSafeInteger(extension.revision) || extension.revision < 1 || !('augur' in extension))
    throw new Error(file + ': invalid antipattern OKF metadata');
  entries.push({
    item: { id: extension.id, revision: extension.revision, title: sections.title, summary: sections.implementation,
      detect: extension.detect, fix: extension.fix, augur: extension.augur, source: 'catalog', sourceRef: null,
      createdAt: extension.createdAt },
    documentPath: 'quality/items/' + antipatternDirectory + '/' + file,
    experience: sections.experience, requiredCriteria: sections.requiredCriteria, additionalCriteria: sections.additionalCriteria,
  });
}
const fingerprint = createHash('sha256').update(JSON.stringify(entries.map(({ documentPath, ...entry }) => entry))).digest('hex').slice(0, 12);
// Parsing here applies the same schema the server uses, so a malformed detect/fix/augur never reaches data/.
const catalog = antipatternCatalogSchema.parse({ schemaVersion: 1, version: 'antipatterns+' + fingerprint, entries });
const overview = ['# Elegantia アンチパターン', '', '個別OKF Markdownが正本です。JSONとこの一覧は生成物です。',
  'Genius由来の登録項目はSQLiteにあり、GET /api/antipatterns で統合して返します。', '', '版: ' + catalog.version, ''];
for (const { item, documentPath, ...rest } of catalog.entries) {
  const link = documentPath.slice('quality/'.length).split('/').map(part => encodeURIComponent(part).replace(/[()]/g, c => '%' + c.charCodeAt(0).toString(16))).join('/');
  const sections = { title: item.title, implementation: item.summary, ...rest };
  overview.push('## [' + item.id + ' ' + item.title + '](' + link + ')', '');
  for (const [label, key] of okfFields.slice(1)) overview.push('### ' + label, '', sections[key], '');
  overview.push('### レビューで探す兆候', '', ...item.detect.map(line => '- ' + line), '', '### 推奨する直し方', '', item.fix, '');
  overview.push('### 自動テスト', '', item.augur ? item.augur.metric + ' p' + item.augur.percentile + ' <= ' + item.augur.threshold + item.augur.unit + '（対象: ' + item.augur.scope + '）' : 'なし（レビュー指摘のみ）', '');
}
await mkdir(new URL('data/', root), { recursive: true });
await writeFile(new URL('data/antipatterns.json', root), JSON.stringify(catalog, null, 2) + '\n', 'utf8');
await writeFile(new URL('quality/antipatterns.md', root), overview.join('\n').trimEnd() + '\n', 'utf8');
process.stdout.write(catalog.entries.length + ' OKF antipatterns compiled; version ' + catalog.version + '\n');
