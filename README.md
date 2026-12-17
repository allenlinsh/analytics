# Analytics

Count page loads on Cloudflare Pages and Workers. Writes go straight to Workers Analytics Engine. No browser script, cookies, or runtime dependencies.

<img src="https://raw.githubusercontent.com/allenlinsh/analytics/main/examples/preview.gif" width="596" alt="Running cf-traffic example_visits shows arrivals and page loads by page, referrer, country, and device.">

The recording shows `cf-traffic example_visits` with sample data.

## Setup

```sh
npm install github:allenlinsh/analytics
```

Add a dataset binding to `wrangler.jsonc`. Give each project a separate dataset.

```json
{
  "analytics_engine_datasets": [
    { "binding": "TRAFFIC", "dataset": "example_visits" }
  ]
}
```

### Pages

In `functions/_middleware.js`, set the production hostname. Use [`_routes.json`](https://developers.cloudflare.com/pages/functions/routing/) to limit invocations to public pages.

```js
import { track } from '@allenlinsh/analytics';

export const onRequestGet = track({
  hostname: 'www.example.org',
  internalHosts: ['example.org'],
});
```

`internalHosts` lists additional domains that count as internal referrers. Set `binding` if your binding has a name other than `TRAFFIC`.

### Workers

Call `recordPage` with your existing response. For static assets, configure the selected routes to [run the Worker first](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/).

```js
import { recordPage } from '@allenlinsh/analytics';

export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request);
    recordPage(request, response, env.TRAFFIC, { hostname: 'example.org' });
    return response;
  },
};
```

## Customization

Use an array for multiple production hosts. Requests from other hosts are ignored. The listed hosts count as internal referrers.

- [Pages middleware](examples/pages/functions/_middleware.js) uses a binding named `COUNTS`, groups post IDs, and skips monitoring requests. Its [route file](examples/pages/public/_routes.json) limits which pages run the function.
- [Worker](examples/worker.js) tracks two domains and skips private pages.

`filter(request, response)` runs after the built-in checks. Return `false` to skip the request. `page(pathname)` returns the label to store or `null` to skip the page. Both callbacks are synchronous.

## Report

Use Node 22+ with a signed-in Wrangler installation, or set `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` with Account Analytics read access. Run from the consuming project.

```sh
npx cf-traffic example_visits       # last 24 hours
npx cf-traffic example_visits 168   # last 7 days
```

A load is a successful HTML navigation that reaches the server. An arrival is a load with an external or missing referrer. Reloads can count again. Client-side navigation and offline cache hits are invisible. Bot and prefetch filtering is approximate.

Each event stores the path, referrer hostname or category, country, and device class. Query strings, IP addresses, and raw user agents are omitted. Exclude routes with sensitive path segments.
