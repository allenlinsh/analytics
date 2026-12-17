import { track } from '@allenlinsh/analytics';

export const onRequestGet = track({
  hostname: 'blog.example.org',
  binding: 'COUNTS',
  filter: request => !request.headers.has('X-Monitor'),
  page: path => path.replace(/^\/posts\/\d+(?=\/|$)/, '/posts/:id'),
});
