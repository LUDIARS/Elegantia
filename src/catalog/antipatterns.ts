import { readFile } from 'node:fs/promises';
import { antipatternCatalogSchema, type AntipatternCatalog } from '../../shared/antipattern.js';
import { contract } from '../contract-runtime.js'; /* augur-inject:import:b032c6bb */
import augurContract_cf0fc8a7 from '../contracts/antipattern-catalog.contract.js'; /* augur-inject:contract-predicate:ddda7ec0 */

export async function loadAntipatternCatalog(path: string): Promise<AntipatternCatalog> {
  return antipatternCatalogSchema.parse(JSON.parse(await readFile(path, 'utf8')));
}
// @ts-expect-error augur-inject
loadAntipatternCatalog = contract(loadAntipatternCatalog, { ...augurContract_cf0fc8a7, contractId: 'C-1', mode: 'observe', sample: 1, where: 'src/catalog/antipatterns.ts:4', rule: 'contract-wrap', id: 'cf0fc8a7' }); /* augur-inject:contract-wrap:cf0fc8a7 */
