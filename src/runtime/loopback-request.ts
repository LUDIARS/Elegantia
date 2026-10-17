import { contract } from '../contract-runtime.js'; /* augur-inject:import:a829b10c */
import augurContract_7cf20977 from '../contracts/loopback-request.contract.ts'; /* augur-inject:contract-predicate:6d91f48b */
const loopbackAddresses = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
const proxyHeaders = ['cf-connecting-ip', 'cf-access-jwt-assertion', 'x-forwarded-for', 'x-forwarded-host', 'forwarded'];

export interface RequestOrigin {
  remoteAddress: string | undefined;
  header(name: string): string | undefined;
}

/**
 * Service-to-service writes (Genius registration) accept only a direct loopback caller.
 * A Tunnel also connects from loopback, so its proxy headers and a non-loopback Host reject the request
 * regardless of the server's public/local mode.
 */
export function isLoopbackRequest(port: number, request: RequestOrigin): boolean {
  if (!request.remoteAddress || !loopbackAddresses.has(request.remoteAddress)) return false;
  if (proxyHeaders.some(name => request.header(name) !== undefined)) return false;
  const hosts = ['127.0.0.1:' + port, 'localhost:' + port];
  const host = request.header('host')?.toLowerCase();
  if (!host || !hosts.includes(host)) return false;
  const origin = request.header('origin');
  return !origin || hosts.some(value => origin === 'http://' + value);
}
// @ts-expect-error augur-inject
isLoopbackRequest = contract(isLoopbackRequest, { ...augurContract_7cf20977, contractId: 'C-4', mode: 'observe', sample: 1, where: 'src/runtime/loopback-request.ts:14', rule: 'contract-wrap', id: '7cf20977' }); /* augur-inject:contract-wrap:7cf20977 */
