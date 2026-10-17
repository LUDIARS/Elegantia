import { Hono } from 'hono';
import type { HttpBindings } from '@hono/node-server';
import type { Writer } from '@ludiars/vestigium';
import { antipatternInputSchema, type Antipattern, type AntipatternCatalog, type AntipatternList } from '../../shared/antipattern.js';
import type { AntipatternStore } from '../db/antipatterns.js';
import { isLoopbackRequest } from '../runtime/loopback-request.js';
import { clientError } from './errors.js';
import { contract } from '../contract-runtime.js'; /* augur-inject:import:6b8a0fb0 */
import augurContract_4631a8c7 from '../contracts/antipattern-merge.contract.js'; /* augur-inject:contract-predicate:b234dc36 */

export interface AntipatternRouterOptions {
  catalog: AntipatternCatalog; store: AntipatternStore; port: number; maxPayloadBytes: number; logger: Writer;
}

/** Catalog entries first in OKF order, then Genius registrations in the store's order. */
export function mergeAntipatterns(catalog: AntipatternCatalog, stored: Antipattern[]): AntipatternList {
  return { items: [...catalog.entries.map(entry => entry.item), ...stored] };
}
// @ts-expect-error augur-inject
mergeAntipatterns = contract(mergeAntipatterns, { ...augurContract_4631a8c7, contractId: 'C-2', mode: 'observe', sample: 1, where: 'src/http/antipatterns.ts:14', rule: 'contract-wrap', id: '4631a8c7' }); /* augur-inject:contract-wrap:4631a8c7 */

/** GET is public (no secrets in bodies); POST is the Genius registration path and loopback-only. */
export function antipatternRouter(options: AntipatternRouterOptions): Hono<{ Bindings: Partial<HttpBindings> }> {
  const { catalog, store, port, maxPayloadBytes, logger } = options;
  const app = new Hono<{ Bindings: Partial<HttpBindings> }>();
  app.get('/', c => {
    // A store failure surfaces as 500 rather than a catalog-only list that would hide Genius entries.
    return c.json(mergeAntipatterns(catalog, store.list()));
  });
  app.post('/', async c => {
    if (!isLoopbackRequest(port, { remoteAddress: c.env?.incoming?.socket?.remoteAddress, header: name => c.req.header(name) }))
      return c.json({ error: 'Loopback callers only' }, 403);
    const text = await c.req.text();
    if (Buffer.byteLength(text) > maxPayloadBytes) return c.json({ error: 'Payload too large' }, 413);
    let raw: unknown;
    try { raw = JSON.parse(text); } catch { return c.json({ error: 'Invalid JSON' }, 400); }
    const parsed = antipatternInputSchema.safeParse(raw);
    if (!parsed.success) return c.json({ error: clientError(parsed.error) }, 400);
    const result = store.register(parsed.data);
    logger.write({ msg: 'Antipattern registered', ctx: { id: result.id, created: result.created } });
    return c.json(result, result.created ? 201 : 200);
  });
  return app;
}
