/** Test helper: serves /public/data from disk to the data loader. */
import { readFile } from 'node:fs/promises';
import { configureDataLoader, loadCore, loadDistrict, resetDataLoader } from './dataLoader';

export const DATA_DIR = new URL('../../public/data/', import.meta.url);

export async function diskFetcher(url: string): Promise<Response> {
  const file = url.replace(/^.*?data\//, '').replace(/\?.*$/, '');
  try {
    return new Response(await readFile(new URL(file, DATA_DIR), 'utf8'), {
      headers: { 'content-type': 'application/json' },
    });
  } catch {
    return new Response('', { status: 404 });
  }
}

export async function loadAllData(): Promise<void> {
  resetDataLoader();
  configureDataLoader({ fetcher: diskFetcher, retryDelaysMs: [] });
  const core = await loadCore();
  await Promise.all(core.meta.districts.map((d) => loadDistrict(d.id)));
}
