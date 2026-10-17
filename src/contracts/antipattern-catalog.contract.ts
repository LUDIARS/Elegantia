// C-1 loadAntipatternCatalog(path): AP01-AP03 in order, each with detect and fix;
// AP01/AP02 carry the default api_latency guardrail and AP03 is review-only.

type Augur = { readonly metric: string; readonly threshold: number; readonly unit: string; readonly percentile: number; readonly scope: string } | null;
type Catalog = { readonly entries: ReadonlyArray<{ readonly item: { readonly id: string; readonly detect: readonly string[]; readonly fix: string; readonly augur: Augur } }> };

const latency = (augur: Augur): boolean => augur !== null && augur.metric === 'api_latency' && augur.threshold === 1000
  && augur.unit === 'ms' && augur.percentile === 95 && augur.scope === '*';

export default {
  post: (result: Catalog): true | string => {
    const items = result.entries.map(entry => entry.item);
    if (items.slice(0, 3).map(item => item.id).join(',') !== 'AP01,AP02,AP03') return 'catalog must start with AP01, AP02, AP03';
    if (items.some(item => item.detect.length === 0 || !item.fix)) return 'every antipattern needs detect and fix';
    if (!latency(items[0].augur) || !latency(items[1].augur)) return 'AP01 and AP02 must measure api_latency p95 <= 1000ms';
    return items[2].augur === null || 'AP03 is review-only (augur null)';
  },
};
