import type { ManifestVersion } from '../src/lib/core/versions';

export const MANIFEST_URL = 'https://piston-meta.mojang.com/mc/game/version_manifest_v2.json';

export interface Manifest {
  latest: { release: string; snapshot: string };
  versions: ManifestVersion[];
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Retries network errors, 429/5xx and unreadable bodies with backoff (2s, 4s, 8s, 16s): one blip failed a whole data run. */
export async function fetchManifest(attempt = 0): Promise<Manifest> {
  try {
    const res = await fetch(MANIFEST_URL);
    if (!res.ok) {
      const err = new Error(`Mojang manifest ${res.status}`);
      if (res.status !== 429 && res.status < 500) throw Object.assign(err, { final: true });
      throw err;
    }
    return (await res.json()) as Manifest;
  } catch (e) {
    if ((e as { final?: boolean }).final || attempt >= 4) throw e;
    console.warn(`[mojang] manifest fetch failed (${(e as Error).message}); retrying`);
    await sleep(2000 * 2 ** attempt);
    return fetchManifest(attempt + 1);
  }
}
