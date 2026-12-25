/* Offline support. The version and file list are filled in at build time (vite.config.ts). */
const VERSION = '__SW_VERSION__';
const PRECACHE = self.__PRECACHE_PLACEHOLDER__ || [];
const SHELL = `pm-shell-${VERSION}`;
const DATA = `pm-data-${VERSION}`;
const FONTS = 'pm-fonts-v1';
// Font file names change over the years; without a limit the old ones would pile up.
const FONT_LIMIT = 60;
const SCOPE = new URL('./', self.location.href).pathname;

const isDistrict = (url) => url.pathname.startsWith(`${SCOPE}data/districts/`);
const isFont = (url) => url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
// The app adds ?v=<sync time> to data files; one cached copy per file is enough.
const keyFor = (url) => url.origin + url.pathname;

async function trim(cache, limit) {
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - limit)).map((key) => cache.delete(key)));
}

async function put(cacheName, key, response) {
  const html = response.headers.get('content-type')?.includes('text/html');
  // Failures are never stored, nor is a host's "not found" page in place of a data file or script.
  if (!response.ok || (html && /\.(json|js|css)$/.test(key))) return response;
  const cache = await caches.open(cacheName);
  await cache.put(key, response.clone()).catch(() => {});
  if (cacheName === FONTS) await trim(cache, FONT_LIMIT);
  return response;
}

/** Districts the citizen has already opened move to the new version, fresh if the network allows. */
async function carryOverDistricts() {
  const target = await caches.open(DATA);
  for (const name of await caches.keys()) {
    if (!name.startsWith('pm-data-') || name === DATA) continue;
    const old = await caches.open(name);
    for (const request of await old.keys()) {
      if (!isDistrict(new URL(request.url))) continue;
      // A stalled or cut-off download must not block the update: fall back to the old copy.
      try {
        const fresh = await fetch(request.url, { cache: 'no-cache', signal: AbortSignal.timeout(8000) });
        if (!fresh.ok) throw new Error('HTTP ' + fresh.status);
        await target.put(request, fresh);
      } catch {
        await target.put(request, await old.match(request));
      }
    }
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const shell = await caches.open(SHELL);
      await shell.addAll(PRECACHE.map((path) => new Request(SCOPE + path, { cache: 'reload' })));
      await carryOverDistricts();
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keep = [SHELL, DATA, FONTS];
      await Promise.all((await caches.keys()).filter((n) => n.startsWith('pm-') && !keep.includes(n)).map((n) => caches.delete(n)));
      await self.clients.claim();
    })()
  );
});

function respond(request, url) {
  const key = keyFor(url);
  const network = (cacheName) => fetch(request).then((response) => put(cacheName, key, response));

  if (isDistrict(url) || isFont(url)) {
    // Stale while revalidate.
    const cacheName = isFont(url) ? FONTS : DATA;
    return caches.match(isFont(url) ? request.url : key, { cacheName, ignoreVary: true }).then((hit) => {
      const update = fetch(request).then((response) => put(cacheName, isFont(url) ? request.url : key, response));
      if (!hit) return update;
      update.catch(() => {});
      return hit;
    });
  }
  // Cache first: the shell and the core data files belong to this version.
  const shellKey = request.mode === 'navigate' ? `${url.origin}${SCOPE}index.html` : key;
  return caches.match(shellKey, { cacheName: SHELL, ignoreVary: true }).then((hit) => hit || network(SHELL));
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET') return;
  if (!isFont(url) && !(url.origin === self.location.origin && url.pathname.startsWith(SCOPE))) return;
  const response = respond(request, url);
  event.respondWith(response);
  event.waitUntil(response.catch(() => {}));
});

/** The page loaded some files before this worker controlled it; store those too. */
self.addEventListener('message', (event) => {
  if (event.data?.type !== 'pm-cache') return;
  event.waitUntil(
    Promise.all(
      event.data.urls.map((href) => {
        const url = new URL(href);
        if (!isDistrict(url) && !isFont(url)) return null;
        // CORS mode: an opaque response cannot be used for a font file.
        return fetch(href, { mode: 'cors' })
          .then((response) => put(isFont(url) ? FONTS : DATA, isFont(url) ? href : keyFor(url), response))
          .catch(() => {});
      })
    )
  );
});
