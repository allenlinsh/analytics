const bots = /bot\b|crawler|spider|preview|headless|lighthouse|facebookexternalhit|whatsapp|curl\/|wget\/|python-requests/i;

function matches(host, hostname) {
  return Array.isArray(hostname) ? hostname.includes(host) : hostname === host;
}

function source(referer, { hostname, internalHosts = [] }) {
  if (!referer || !URL.canParse(referer)) return 'direct';
  const host = new URL(referer).hostname;
  if (!host || host.startsWith('[') || /\.\d+$/.test(host)) return 'direct';
  return matches(host, hostname) || internalHosts.includes(host) ? 'internal' : host;
}

function device(ua) {
  if (/iPad|Tablet|Android(?!.*Mobile)/i.test(ua)) return 'tablet';
  return /Mobile|iPhone|Android/i.test(ua) ? 'mobile' : 'desktop';
}

export function recordPage(request, response, dataset, options) {
  if (request.method !== 'GET' || response.status !== 200) return;
  if (!response.headers.get('content-type')?.startsWith('text/html')) return;
  const { hostname, pathname } = new URL(request.url);
  if (!matches(hostname, options.hostname)) return;

  const headers = request.headers;
  const mode = headers.get('sec-fetch-mode');
  if (mode && mode !== 'navigate') return;
  const dest = headers.get('sec-fetch-dest');
  if (dest ? dest !== 'document' : !headers.get('accept')?.includes('text/html')) return;
  if (/prefetch|prerender/i.test(headers.get('sec-purpose') || headers.get('purpose'))) return;

  const ua = headers.get('user-agent');
  if (!ua || bots.test(ua) || request.cf?.botManagement?.verifiedBot) return;
  try {
    if (options.filter && !options.filter(request, response)) return;
    const page = options.page ? options.page(pathname) : pathname;
    if (!page) return;
    const referrer = source(headers.get('referer'), options);
    dataset.writeDataPoint({
      indexes: [page],
      blobs: [referrer, request.cf?.country || 'XX', device(ua)],
      doubles: [referrer === 'internal' ? 0 : 1],
    });
  } catch {
    console.warn('Could not record page load');
  }
}

export function track({ binding = 'TRAFFIC', ...options }) {
  return async ({ request, env, next }) => {
    const response = await next();
    recordPage(request, response, env[binding], options);
    return response;
  };
}
