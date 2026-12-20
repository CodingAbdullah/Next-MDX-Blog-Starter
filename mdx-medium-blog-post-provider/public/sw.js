/* Service worker — offline reading for the MDX blog.
 *
 * Strategy
 *   - Article pages and listings: network-first, falling back to the last cached copy, so
 *     readers always get fresh content online and every article they have opened works offline.
 *   - Build assets (/_next/static, fonts, images): cache-first (they are content-hashed/immutable).
 *   - Never cached: /api, /admin, /account, /login, /auth, redirects, non-GET requests.
 *
 * Bump CACHE_VERSION to discard every cache from previous releases.
 */
const CACHE_VERSION = "v1";
const PAGE_CACHE = `pages-${CACHE_VERSION}`;
const ASSET_CACHE = `assets-${CACHE_VERSION}`;
const OFFLINE_URL = "/offline";
const MAX_CACHED_PAGES = 60;
const MAX_CACHED_ASSETS = 200;

const PRECACHE_URLS = [OFFLINE_URL, "/", "/sample-blog-post-page", "/reading-list"];
const NEVER_CACHE = [/^\/api\//, /^\/admin(\/|$)/, /^\/account(\/|$)/, /^\/login(\/|$)/, /^\/auth\//];

self.addEventListener("install", (event) => {
    event.waitUntil(
        caches
            .open(PAGE_CACHE)
            .then((cache) => Promise.allSettled(PRECACHE_URLS.map((url) => cache.add(new Request(url, { cache: "reload" })))))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((keys) => Promise.all(keys.filter((key) => key !== PAGE_CACHE && key !== ASSET_CACHE).map((key) => caches.delete(key))))
            .then(() => self.clients.claim())
    );
});

async function trimCache(cacheName, maxEntries) {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    await Promise.all(keys.slice(0, Math.max(0, keys.length - maxEntries)).map((key) => cache.delete(key)));
}

// Article pages are server-rendered with "Cache-Control: no-store" (view counts), so pages are
// judged on status alone; private areas are excluded by path (NEVER_CACHE) instead.
function isCacheablePage(response) {
    // Redirected responses cannot be replayed for navigations (and usually mean a sign-in redirect)
    return Boolean(response) && response.ok && response.type === "basic" && !response.redirected;
}

function isCacheableAsset(response) {
    if (!response || !response.ok || response.type === "opaque") return false;
    return !/\bno-store\b/.test(response.headers.get("Cache-Control") || "");
}

async function networkFirst(request) {
    const cache = await caches.open(PAGE_CACHE);

    try {
        const response = await fetch(request);
        if (isCacheablePage(response)) {
            await cache.put(request, response.clone());
            void trimCache(PAGE_CACHE, MAX_CACHED_PAGES);
        }
        return response;
    } catch {
        const cached = await cache.match(request, { ignoreVary: true });
        if (cached) return cached;
        const offline = await cache.match(OFFLINE_URL);
        return offline || new Response("You are offline.", { status: 503, headers: { "Content-Type": "text/plain" } });
    }
}

async function cacheFirst(request) {
    const cache = await caches.open(ASSET_CACHE);
    const cached = await cache.match(request);
    if (cached) return cached;

    const response = await fetch(request);
    if (isCacheableAsset(response)) {
        await cache.put(request, response.clone());
        void trimCache(ASSET_CACHE, MAX_CACHED_ASSETS);
    }
    return response;
}

self.addEventListener("fetch", (event) => {
    const { request } = event;
    if (request.method !== "GET") return;

    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;
    if (NEVER_CACHE.some((pattern) => pattern.test(url.pathname))) return;
    // Draft Mode previews carry the bypass cookie; skip anything that looks like a preview
    if (url.searchParams.has("__nextDataReq") || request.headers.get("Next-Router-Prefetch")) return;

    if (request.mode === "navigate") {
        event.respondWith(networkFirst(request));
        return;
    }

    if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/_next/image") || /\.(?:woff2?|png|jpe?g|svg|webp|avif|ico)$/.test(url.pathname)) {
        event.respondWith(cacheFirst(request));
    }
});
