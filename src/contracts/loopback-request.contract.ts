// C-4 isLoopbackRequest(port, request): true only for a direct loopback caller with a local Host,
// no proxy or Tunnel headers, and no foreign Origin.

type Request = { readonly remoteAddress: string | undefined; header(name: string): string | undefined };

const proxyHeaders = ['cf-connecting-ip', 'cf-access-jwt-assertion', 'x-forwarded-for', 'x-forwarded-host', 'forwarded'];

export default {
  post: (result: boolean, port: number, request: Request): true | string => {
    const hosts = ['127.0.0.1:' + port, 'localhost:' + port];
    const host = request.header('host')?.toLowerCase();
    const origin = request.header('origin');
    const expected = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(request.remoteAddress ?? '')
      && proxyHeaders.every(name => request.header(name) === undefined)
      && !!host && hosts.includes(host) && (!origin || hosts.some(value => origin === 'http://' + value));
    return result === expected || 'loopback decision must follow address, Host, proxy headers and Origin';
  },
};
