/**
 * Cached loader for the split static directory in /public/data.
 * Core files load once; each district file loads on first use. Failures are not cached.
 */
import type {
  AuthorityRecord,
  CoreData,
  DirectoryMeta,
  DistrictData,
  IssueCategoryRecord,
  PincodeEntry,
} from '../types/app';

export class DataLoadError extends Error {
  constructor(message: string, readonly retryable: boolean) {
    super(message);
    this.name = 'DataLoadError';
  }
}

type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;

const DEFAULTS = {
  fetcher: ((url, init) => fetch(url, init)) as Fetcher,
  retryDelaysMs: [700, 2000],
  timeoutMs: 15000, // a stalled 2G request must end in a retry, not an endless skeleton
};
let config = { ...DEFAULTS };

let core: CoreData | null = null;
let corePromise: Promise<CoreData> | null = null;
const districts = new Map<string, DistrictData>();
const pending = new Map<string, Promise<DistrictData>>();
let revision = 0;

export function configureDataLoader(overrides: Partial<typeof DEFAULTS>): void {
  config = { ...config, ...overrides };
}

export function resetDataLoader(): void {
  config = { ...DEFAULTS };
  core = null;
  corePromise = null;
  districts.clear();
  pending.clear();
  revision += 1;
}

export const getCore = (): CoreData | null => core;
export const getDistrictData = (id: string): DistrictData | undefined => districts.get(id);
/** Increases whenever new data lands in the cache; use as a memo dependency. */
export const getDataRevision = (): number => revision;

function dataUrl(file: string, version?: string): string {
  const base = import.meta.env?.BASE_URL ?? '/';
  return `${base}data/${file}${version ? `?v=${encodeURIComponent(version)}` : ''}`;
}

async function fetchOnce(url: string, init?: RequestInit): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeoutMs);
  try {
    return await readJson(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function readJson(url: string, init: RequestInit): Promise<unknown> {
  let response: Response;
  try {
    response = await config.fetcher(url, init);
  } catch {
    throw new DataLoadError(`Network error for ${url}`, true);
  }
  if (!response.ok) {
    throw new DataLoadError(`HTTP ${response.status} for ${url}`, response.status >= 500);
  }
  // SPA hosts answer missing files with index.html.
  if (response.headers.get('content-type')?.includes('text/html')) {
    throw new DataLoadError(`Expected JSON, got HTML for ${url}`, false);
  }
  try {
    return await response.json();
  } catch {
    // A timeout is slowness, not damage: the saved copy must survive it.
    if (init.signal?.aborted) throw new DataLoadError(`Network error for ${url}`, true);
    // Usually a download cut off on a weak connection.
    throw new DataLoadError(`Invalid JSON for ${url}`, true);
  }
}

/** Drops a damaged saved copy so the next request reaches the network. */
async function forgetCached(url: string): Promise<boolean> {
  try {
    if (typeof caches === 'undefined') return false;
    let dropped = false;
    for (const name of await caches.keys()) {
      if (!name.startsWith('pm-')) continue;
      dropped = (await (await caches.open(name)).delete(url, { ignoreSearch: true })) || dropped;
    }
    return dropped;
  } catch {
    return false;
  }
}

async function fetchJson<T>(
  url: string,
  isValid: (body: any) => boolean,
  init?: RequestInit
): Promise<T> {
  let purged = false;
  for (let attempt = 0; ; attempt += 1) {
    try {
      const body = await fetchOnce(url, init);
      if (!body || !isValid(body)) {
        throw new DataLoadError(`Unexpected data shape in ${url}`, false);
      }
      return body as T;
    } catch (error) {
      const damaged = error instanceof DataLoadError && /^(Invalid JSON|Unexpected data)/.test(error.message);
      if (damaged && !purged && (await forgetCached(url))) {
        purged = true;
        attempt -= 1;
        continue;
      }
      const delay = config.retryDelaysMs[attempt];
      if (!(error instanceof DataLoadError) || !error.retryable || delay === undefined) throw error;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

/** Drops any non-https portal link before it can reach an href. */
function safePortals<T extends { portalUrl?: string | null }>(records: T[]): T[] {
  return records.map((r) =>
    r.portalUrl && !r.portalUrl.startsWith('https://') ? { ...r, portalUrl: undefined } : r
  );
}

function safeGuides(guides: CoreData['submissionGuides']): CoreData['submissionGuides'] {
  return Object.fromEntries(
    Object.entries(guides).map(([id, g]) => [
      id,
      g.officialSubmitUrl && !g.officialSubmitUrl.startsWith('https://')
        ? { ...g, officialSubmitUrl: undefined }
        : g,
    ])
  );
}

async function fetchCore(): Promise<CoreData> {
  const meta = await fetchJson<DirectoryMeta>(
    dataUrl('meta.json'),
    (b) => Array.isArray(b.districts) && typeof b.lastSyncedAt === 'string',
    { cache: 'no-cache' } // revalidate, so a new sync is picked up
  );
  const v = meta.lastSyncedAt;
  const [state, issues, pincodes] = await Promise.all([
    fetchJson<{
      authorities: AuthorityRecord[];
      submissionGuides?: CoreData['submissionGuides'];
    }>(
      dataUrl('authorities-state.json', v),
      (b) => Array.isArray(b.authorities)
    ),
    fetchJson<{ issues: IssueCategoryRecord[] }>(
      dataUrl('issues.json', v),
      (b) => Array.isArray(b.issues) && b.issues.length > 0
    ),
    fetchJson<Record<string, PincodeEntry>>(
      dataUrl('pincode-index.json', v),
      (b) => typeof b === 'object'
    ),
  ]);
  return {
    meta: { ...meta, districts: safePortals(meta.districts) },
    stateAuthorities: safePortals(state.authorities),
    issues: issues.issues,
    pincodes,
    submissionGuides: safeGuides(state.submissionGuides ?? {}),
  };
}

export function loadCore(): Promise<CoreData> {
  corePromise ??= fetchCore().then(
    (data) => {
      core = data;
      revision += 1;
      return data;
    },
    (error) => {
      corePromise = null;
      throw error;
    }
  );
  return corePromise;
}

export async function loadDistrict(id: string): Promise<DistrictData> {
  const cached = districts.get(id);
  if (cached) return cached;
  const inFlight = pending.get(id);
  if (inFlight) return inFlight;

  const request = loadCore()
    .then((c) => {
      // The path comes from the index, never from the id: ids can arrive from imported backups.
      const entry = c.meta.districts.find((d) => d.id === id);
      if (!entry) throw new DataLoadError(`Unknown district ${id}`, false);
      return fetchJson<DistrictData>(
        dataUrl(entry.dataFile, c.meta.lastSyncedAt),
        (b) => b.id === id && Array.isArray(b.talukas) && Array.isArray(b.authorities)
      );
    })
    .then((data) => {
      const safe = { ...data, authorities: safePortals(data.authorities) };
      districts.set(id, safe);
      revision += 1;
      return safe;
    })
    .finally(() => pending.delete(id));

  pending.set(id, request);
  return request;
}
