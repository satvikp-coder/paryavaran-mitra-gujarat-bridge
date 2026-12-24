import { useCallback, useEffect, useState } from 'react';
import { getCore, getDataRevision, getDistrictData, loadCore, loadDistrict } from '../utils/dataLoader';

export interface DataState {
  ready: boolean;
  failed: boolean;
  retry: () => void;
  revision: number;
}

/**
 * Ensures the core files and the given districts are cached. Unknown district ids are ignored.
 * Already-cached data is ready on the first render, so no skeleton flashes.
 */
export function useData(districtIds: string[] = []): DataState {
  const key = [...new Set(districtIds)].join(',');
  const [attempt, setAttempt] = useState(0);
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const [, setLoaded] = useState(0);

  const core = getCore();
  const ready =
    core !== null &&
    districtIds.every(
      (id) => !core.meta.districts.some((d) => d.id === id) || getDistrictData(id) !== undefined
    );
  const failed = !ready && failedKey === key;

  useEffect(() => {
    if (ready) return;
    let live = true;
    setFailedKey(null);
    loadCore()
      .then((c) =>
        Promise.all(
          key
            .split(',')
            .filter((id) => c.meta.districts.some((d) => d.id === id))
            .map(loadDistrict)
        )
      )
      .then(
        () => live && setLoaded((n) => n + 1),
        () => live && setFailedKey(key)
      );
    return () => {
      live = false;
    };
  }, [key, attempt, ready]);

  const retry = useCallback(() => {
    setFailedKey(null);
    setAttempt((n) => n + 1);
  }, []);

  // Try again on its own when the phone regains signal.
  useEffect(() => {
    if (!failed) return;
    window.addEventListener('online', retry);
    return () => window.removeEventListener('online', retry);
  }, [failed, retry]);

  return { ready, failed, retry, revision: getDataRevision() };
}
