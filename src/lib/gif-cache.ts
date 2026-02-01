// Simple in-memory cache for preloaded GIF/webp images
// Keyed by id or URL; stores object URLs so components can use them immediately

type CacheEntry = {
  objectUrl: string;
  size?: number;
  url: string; // original URL
  revoke: () => void;
};

const map = new Map<string, CacheEntry>();

export function getGif(idOrUrl: string): string | undefined {
  const e = map.get(idOrUrl);
  if (e && e.objectUrl) return e.objectUrl;
  // Try opposite key (if id provided, check url; if url provided, check id)
  let found: string | undefined = undefined;
  map.forEach((v, k) => {
    if (found) return;
    if (k === idOrUrl || v.url === idOrUrl) {
      found = v.objectUrl;
    }
  });
  return found;
}

export function setGif(key: string, url: string, objectUrl: string, size?: number) {
  const entry: CacheEntry = { objectUrl, size, url, revoke: () => { try { URL.revokeObjectURL(objectUrl); } catch {} } };
  // Revoke and replace for id key
  const prevById = map.get(key);
  if (prevById && prevById.objectUrl && prevById.objectUrl !== objectUrl) {
    try { URL.revokeObjectURL(prevById.objectUrl); } catch {}
  }
  map.set(key, entry);
  // Revoke and replace for url key
  const prevByUrl = map.get(url);
  if (prevByUrl && prevByUrl.objectUrl && prevByUrl.objectUrl !== objectUrl) {
    try { URL.revokeObjectURL(prevByUrl.objectUrl); } catch {}
  }
  map.set(url, entry);
}

export function revokeAll() {
  map.forEach((e) => {
    try { URL.revokeObjectURL(e.objectUrl); } catch {}
  });
  map.clear();
}

export type { CacheEntry };
