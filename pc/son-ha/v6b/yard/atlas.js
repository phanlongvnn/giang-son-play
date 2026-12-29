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
  let response;
  try {
    response = await fetch(url, {
      signal, priority: warm ? 'low' : 'auto',
      headers: tag ? {'If-None-Match':tag} : {}
    });
  } catch (err) {
    if (!tag || signal?.aborted) throw err;
    response = await fetch(url, {signal, priority: warm ? 'low' : 'auto'});
  }
  if (response.status === 304 && saved) return warm ? null : saved.blob();
  if (!response.ok && tag) {
    response = await fetch(url, {signal, priority: warm ? 'low' : 'auto'});
  }
  if (!response.ok) throw Error('HTTP ' + response.status);
  if (!warm) return response.blob();
  if (cache && response.headers.has('ETag')) {
    try { await cache.put(url, response.clone()); } catch {}
  }
  try { await response.blob(); } catch {}
  return null;
}
