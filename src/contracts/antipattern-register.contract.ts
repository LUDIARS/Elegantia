// C-3 registerAntipattern(db, now, raw): the ID is a pure function of sourceRef, so a resend maps to the same entry.

import { createHash } from 'node:crypto';

export default {
  post: (result: { readonly id: string; readonly created: boolean }, _db: unknown, _now: unknown, raw: { readonly sourceRef: string }): true | string => {
    const expected = 'AP-G-' + createHash('sha256').update(raw.sourceRef).digest('hex').slice(0, 12);
    if (result.id !== expected) return 'registered ID must derive from sourceRef';
    return typeof result.created === 'boolean' || 'created must be a boolean';
  },
};
