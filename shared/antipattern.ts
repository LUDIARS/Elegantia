import { z } from 'zod';

// Antipatterns are the review-side counterpart of quality criteria: catalog entries are
// OKF Markdown, Genius-derived entries live in SQLite, and both share this public shape.
export const catalogAntipatternIdPattern = /^AP\d{2}$/;
export const geniusAntipatternIdPattern = /^AP-G-[0-9a-f]{12}$/;
export const sourceRefPattern = /^genius:card:[A-Za-z0-9._:-]{1,160}$/;
export const antipatternDocumentPathPattern = /^quality\/items\/AP-[^/\\\x00-\x1f]+\/AP\d{2}-[^/\\\x00-\x1f]+\.md$/;

const text = (max: number) => z.string().trim().min(1).max(max);
export const augurSchema = z.object({
  metric: z.string().regex(/^[a-z][a-z0-9_]{0,63}$/),
  threshold: z.number().positive().finite(),
  unit: z.string().regex(/^[a-z%]{1,16}$/),
  percentile: z.number().int().min(1).max(100),
  scope: text(200),
}).strict();
export const detectSchema = z.array(text(500)).min(1).max(20);

export const antipatternSchema = z.object({
  id: z.string().refine(id => catalogAntipatternIdPattern.test(id) || geniusAntipatternIdPattern.test(id)),
  revision: z.number().int().positive(),
  title: text(200),
  summary: text(2000),
  detect: detectSchema,
  fix: text(2000),
  augur: augurSchema.nullable(),
  source: z.enum(['catalog', 'genius']),
  sourceRef: z.string().regex(sourceRefPattern).nullable(),
  createdAt: z.string().datetime({ offset: true }),
}).strict().superRefine((item, ctx) => {
  const catalog = item.source === 'catalog';
  if (catalog !== catalogAntipatternIdPattern.test(item.id) || catalog !== (item.sourceRef === null))
    ctx.addIssue({ code: 'custom', message: 'Antipattern source, id and sourceRef disagree' });
});

/** Catalog entries also carry the five OKF sections and the source document for downloads. */
export const catalogAntipatternSchema = z.object({
  item: antipatternSchema,
  documentPath: z.string().regex(antipatternDocumentPathPattern),
  experience: text(2000),
  requiredCriteria: text(2000),
  additionalCriteria: text(2000),
}).strict();
export const antipatternCatalogSchema = z.object({
  schemaVersion: z.literal(1),
  version: z.string().min(1),
  entries: z.array(catalogAntipatternSchema).min(1),
}).strict().superRefine((catalog, ctx) => {
  if (catalog.entries.some(entry => entry.item.source !== 'catalog'))
    ctx.addIssue({ code: 'custom', message: 'Catalog file may only hold catalog antipatterns' });
  if (new Set(catalog.entries.map(entry => entry.item.id)).size !== catalog.entries.length)
    ctx.addIssue({ code: 'custom', message: 'Duplicate antipattern IDs' });
});

/** POST /api/antipatterns body. Registration is final: there is no draft state. */
export const antipatternInputSchema = z.object({
  sourceRef: z.string().regex(sourceRefPattern),
  title: text(200),
  summary: text(2000),
  detect: detectSchema,
  fix: text(2000),
  tags: z.array(z.string().trim().min(1).max(64)).max(20).default([]),
  augur: augurSchema.nullable().default(null),
}).strict();

export type Antipattern = z.infer<typeof antipatternSchema>;
export type AntipatternCatalog = z.infer<typeof antipatternCatalogSchema>;
export type AntipatternInput = z.input<typeof antipatternInputSchema>;
export interface AntipatternList { items: Antipattern[] }
