import { recordPage } from '@allenlinsh/analytics';

const options = {
  hostname: ['example.org', 'docs.example.org'],
  page: path => /^\/account(\/|$)/.test(path) ? null : path,
};

export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request);
    recordPage(request, response, env.TRAFFIC, options);
    return response;
  },
};
