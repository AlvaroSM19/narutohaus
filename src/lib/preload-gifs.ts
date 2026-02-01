import { setGif } from '@/lib/gif-cache';

export type PreloadItem = { id: string; url: string };

type Options = {
  concurrency?: number;
  signal?: AbortSignal;
  onProgress?: (p: { loaded: number; total: number; id?: string }) => void;
};

const getAutoConcurrency = (): number => {
  try {
    const nav = (navigator as any);
    const conn = nav?.connection;
    const saveData = !!conn?.saveData;
    const down = Number(conn?.downlink ?? 10);
    if (saveData || down < 1.5) return 2;
  } catch {}
  return 4;
};

export async function preloadGifs(items: PreloadItem[], opts: Options = {}) {
  const total = items.length;
  let loaded = 0;
  const concurrency = opts.concurrency ?? getAutoConcurrency();
  const queue = items.slice();
  const signal = opts.signal;

  const runOne = async (item: PreloadItem) => {
    if (signal?.aborted) return;
    const res = await fetch(item.url, { cache: 'force-cache', signal });
    const blob = await res.blob();
    if (signal?.aborted) return;
    const objectUrl = URL.createObjectURL(blob);
    // Decode first frame to ensure readiness
    await new Promise<void>((resolve) => {
      const img = new Image();
      (img as any).decoding = 'async';
      img.onload = () => resolve();
      img.onerror = () => resolve();
      try { (img as any).decode?.().then(() => resolve()).catch(() => resolve()); } catch {}
      img.src = objectUrl;
    });
    setGif(item.id, item.url, objectUrl, blob.size);
    loaded++;
    opts.onProgress?.({ loaded, total, id: item.id });
  };

  const workers: Promise<void>[] = [];
  for (let i = 0; i < concurrency; i++) {
    workers.push((async () => {
      while (queue.length) {
        if (signal?.aborted) return;
        const next = queue.shift();
        if (!next) break;
        try { await runOne(next); } catch { /* ignore individual errors */ }
      }
    })());
  }
  await Promise.all(workers);
}
