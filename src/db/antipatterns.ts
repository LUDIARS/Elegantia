import { createHash } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { antipatternInputSchema, antipatternSchema, type Antipattern, type AntipatternInput } from '../../shared/antipattern.js';
import { contract } from '../contract-runtime.js'; /* augur-inject:import:7bd650da */
import augurContract_e76a9c5c from '../contracts/antipattern-register.contract.js'; /* augur-inject:contract-predicate:a54c70bd */

/** Genius-derived IDs are a pure function of sourceRef, so a resent card can never mint a second entry. */
export function geniusAntipatternId(sourceRef: string): string {
  return 'AP-G-' + createHash('sha256').update(sourceRef).digest('hex').slice(0, 12);
}

/** Registration is final on insert. The same sourceRef returns the stored entry without updating it. */
export function registerAntipattern(db: DatabaseSync, now: () => Date, raw: AntipatternInput): { id: string; created: boolean } {
  const value = antipatternInputSchema.parse(raw);
  const id = geniusAntipatternId(value.sourceRef);
  const { sourceRef, ...payload } = value;
  const inserted = db.prepare(`INSERT INTO antipatterns(id, source_ref, revision, payload, created_at) VALUES (?, ?, 1, ?, ?)
    ON CONFLICT(source_ref) DO NOTHING`).run(id, sourceRef, JSON.stringify(payload), now().toISOString());
  if (inserted.changes === 1) return { id, created: true };
  const existing = db.prepare('SELECT id FROM antipatterns WHERE source_ref = ?').get(sourceRef);
  if (!existing) throw new Error('Antipattern insert was skipped without a stored row');
  return { id: String(existing.id), created: false };
}
// @ts-expect-error augur-inject
registerAntipattern = contract(registerAntipattern, { ...augurContract_e76a9c5c, contractId: 'C-3', mode: 'observe', sample: 1, where: 'src/db/antipatterns.ts:11', rule: 'contract-wrap', id: 'e76a9c5c' }); /* augur-inject:contract-wrap:e76a9c5c */

/** Genius-derived antipatterns. DDL is owned by migrations/003_antipatterns.sql. */
export class AntipatternStore {
  constructor(private readonly db: DatabaseSync, private readonly now: () => Date) {}
  list(): Antipattern[] {
    return this.db.prepare('SELECT id, source_ref, revision, payload, created_at FROM antipatterns ORDER BY created_at, id').all()
      .map(row => {
        const payload = JSON.parse(String(row.payload)) as Record<string, unknown>;
        return antipatternSchema.parse({ id: row.id, revision: row.revision, title: payload.title, summary: payload.summary,
          detect: payload.detect, fix: payload.fix, augur: payload.augur, source: 'genius', sourceRef: row.source_ref, createdAt: row.created_at });
      });
  }
  register(raw: AntipatternInput): { id: string; created: boolean } {
    return registerAntipattern(this.db, this.now, raw);
  }
}
