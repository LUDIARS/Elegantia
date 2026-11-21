import type { Catalog } from '../../shared/catalog.ts';

type ProjectedCriterion = {
  id: string;
  title: string;
  categoryId: string;
  categoryName: string;
  aspects: readonly string[];
  point: string;
  ux: string;
  required: string;
};

export default {
  post: (groups: Record<string, ProjectedCriterion[]>, catalog: Catalog): true | string => {
    if (Object.keys(groups).join(',') !== catalog.categories.map(category => category.id).join(',')) {
      return 'Category keys must match the source order';
    }
    for (const category of catalog.categories) {
      const source = catalog.items.filter(item => item.categoryId === category.id);
      const projected = groups[category.id];
      if (projected.length !== source.length) return 'Criteria count differs for ' + category.id;
      for (const [index, item] of source.entries()) {
        const criterion = projected[index];
        if (criterion.id !== item.id || criterion.title !== item.title ||
            criterion.categoryId !== category.id || criterion.categoryName !== category.name ||
            criterion.point !== item.implementation || criterion.ux !== item.experience ||
            criterion.required !== item.requiredCriteria) return 'Projection differs for ' + item.id;
        if (!criterion.aspects.length || criterion.aspects.some(aspect => !['ux', 'control', 'game'].includes(aspect))) {
          return 'Invalid aspect hints for ' + item.id;
        }
        if (category.id === 'I' && criterion.aspects.join(',') !== 'ux,game') {
          return 'AI experience criteria must provide ux and game aspect hints: ' + item.id;
        }
      }
    }
    return true;
  },
};
