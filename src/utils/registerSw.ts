const rangeKey = (family: string, range: string) =>
  `${family.replace(/["']/g, '')}|${[...range.matchAll(/[0-9a-f]+/gi)].map((m) => parseInt(m[0], 16)).join()}`;

/**
 * Font files do not show up in the resource list, so they are read from the font stylesheet:
 * only the families and scripts this page has actually drawn.
 */
async function loadedFontUrls(): Promise<string[]> {
  await document.fonts.ready;
  const used = new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => rangeKey(f.family, f.unicodeRange)));
  const urls = new Set<string>();
  for (const link of document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"][href*="fonts.googleapis.com"]')) {
    const css = await (await fetch(link.href)).text();
    for (const [block] of css.matchAll(/@font-face\s*{[^}]*}/g)) {
      const family = block.match(/font-family:\s*([^;]+);/)?.[1];
      const range = block.match(/unicode-range:\s*([^;]+);/)?.[1];
      const url = block.match(/url\((https:[^)]+)\)/)?.[1];
      if (family && range && url && used.has(rangeKey(family, range))) urls.add(url);
    }
  }
  return [...urls];
}

/** Registers the offline worker in production builds only. */
export function registerSw(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;

  const send = (urls: string[]) => {
    if (urls.length) navigator.serviceWorker.controller?.postMessage({ type: 'pm-cache', urls });
  };
  const sendFonts = () => {
    if (navigator.onLine) void loadedFontUrls().then(send, () => {});
  };
  // Everything requested before the worker took over bypassed it, including downloads still in
  // flight at that moment, which only appear in the list once they finish.
  const keepEarlierRequests = () => {
    const claimed = performance.now();
    new PerformanceObserver((list) => {
      send(list.getEntries().filter((e) => e.startTime < claimed).map((e) => e.name));
    }).observe({ type: 'resource', buffered: true });
  };

  window.addEventListener('load', () => {
    const controlled = Boolean(navigator.serviceWorker.controller);
    // On a first visit the district file and fonts arrive before the worker takes over.
    if (!controlled) {
      navigator.serviceWorker.addEventListener('controllerchange', keepEarlierRequests, { once: true });
    }
    // Switching language loads more scripts; keep whatever has been shown.
    void navigator.serviceWorker.ready.then(() => {
      let timer = 0;
      const later = () => {
        window.clearTimeout(timer);
        timer = window.setTimeout(sendFonts, 1500);
      };
      document.fonts.addEventListener('loadingdone', later);
      later();
    });
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`)
      .then((registration) => {
        // A tab left open for days never navigates, so look for a new version when it is reopened.
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') registration.update().catch(() => {});
        });
      })
      .catch(() => {
        // Without a worker the site still works online.
      });
  });
}
