import { z } from 'zod';

// Keep catalog compilation, result input and public document routes on the same IDs.
export const categoryIds = ['C', 'D', 'A', 'P', 'L', 'G', 'E', 'R', 'N', 'B', 'O', 'V', 'J', 'S', 'T', 'M', 'I', 'W', 'Z', 'K', 'Y'] as const;
export const categorySchema = z.enum(categoryIds);
const categoryCharacters = categoryIds.join('');
export const criterionIdPattern = new RegExp(`^[${categoryCharacters}]\\d{2}$`);
export const criterionIdSchema = z.string().regex(criterionIdPattern);
export const criterionDocumentPathPattern = new RegExp(
  `^quality/items/[${categoryCharacters}]-[^/\\\\\\x00-\\x1f]+/[${categoryCharacters}]\\d{2}-[^/\\\\\\x00-\\x1f]+\\.md$`,
);
