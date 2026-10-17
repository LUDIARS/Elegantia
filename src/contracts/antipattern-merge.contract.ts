// C-2 mergeAntipatterns(catalog, stored): catalog entries first in order, then every stored entry.

type Item = { readonly id: string };
type Catalog = { readonly entries: ReadonlyArray<{ readonly item: Item }> };

export default {
  post: (result: { readonly items: readonly Item[] }, catalog: Catalog, stored: readonly Item[]): true | string => {
    const expected = [...catalog.entries.map(entry => entry.item.id), ...stored.map(item => item.id)];
    return result.items.map(item => item.id).join('\n') === expected.join('\n')
      || 'merged list must keep catalog order followed by stored entries';
  },
};
