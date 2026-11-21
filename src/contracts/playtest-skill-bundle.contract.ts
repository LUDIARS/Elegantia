import { createHash } from 'node:crypto';
import { parse } from 'yaml';
import type { Catalog } from '../../shared/catalog.ts';
import type { AntipatternCatalog } from '../../shared/antipattern.ts';

export default {
  post: (bundle: Record<string, string>, catalog: Catalog, antipatterns: AntipatternCatalog): true | string => {
    const manifest = JSON.parse(bundle['manifest.json']);
    if (manifest.catalogVersion !== catalog.version || manifest.criteriaCount !== catalog.items.length ||
        manifest.antipatternCount !== antipatterns.entries.length) return 'Manifest version or count mismatch';

    const references = JSON.parse(bundle['references/antipatterns.json']);
    if (references.version !== antipatterns.version ||
        references.items.map((item: { id: string }) => item.id).join(',') !==
        antipatterns.entries.map(({ item }) => item.id).join(',')) return 'Antipattern version or IDs differ';

    const files = ['SKILL.md', 'references/criteria-by-category.json', 'references/antipatterns.json'];
    if (Object.keys(manifest.sha256).length !== files.length || files.some(file =>
      manifest.sha256[file] !== createHash('sha256').update(bundle[file], 'utf8').digest('hex'))) {
      return 'Bundle checksum mismatch';
    }

    const header = parse(/^---\n([\s\S]*?)\n---\n/.exec(bundle['SKILL.md'])?.[1] ?? '');
    return (header?.name === 'elegantia-playtest-review' && header.version === catalog.version &&
      typeof header.description === 'string' && header.description.length > 0) || 'Invalid skill frontmatter';
  },
};
