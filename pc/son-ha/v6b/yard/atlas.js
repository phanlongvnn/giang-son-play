// This 15 MB atlas exceeds the HTTP cache's per-entry limit on some PCs.
// Keep only its compressed response, validating the local server's ETag on reuse.
const url = new URL('colors.webp', import.meta.url).href;

export async function yardAtlas(warm, signal) {
  let cache, saved;
  try {
    cache = await caches.open('gs-v6b-yard-v2');
    saved = await cache.match(url);
  } catch {
    // Cache Storage may be disabled. The yard still has its normal image loader.
  }
  const tag = saved?.headers.get('ETag');
  if (!warm && !tag) return null;
  const response = await fetch(url, {
    signal, priority: warm ? 'low' : 'auto',
    headers: tag ? {'If-None-Match':tag} : {}
  });
  if (response.status === 304 && tag) return warm ? null : saved.blob();
  if (!response.ok) throw Error('HTTP ' + response.status);
  if (!warm) return response.blob();
  if (cache && response.headers.has('ETag')) await cache.put(url, response);
  else await response.blob();
  return null;
}
