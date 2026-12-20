// Best-effort in-memory sliding-window rate limiter for Route Handlers.
// State is per server instance; for multi-region deployments swap for a shared store (e.g. Upstash).

export interface RateLimiter {
    // true when the key has exceeded its allowance in the current window
    isLimited: (key: string) => boolean;
}

// Never let the bucket map grow without bound under a flood of unique keys
const MAX_TRACKED_KEYS = 10_000;

export function createRateLimiter(maxRequests: number, windowMs: number): RateLimiter {
    const buckets = new Map<string, number[]>();

    return {
        isLimited(key: string): boolean {
            const now = Date.now();
            const recent = (buckets.get(key) ?? []).filter((timestamp) => now - timestamp < windowMs);

            if (recent.length >= maxRequests) {
                buckets.set(key, recent);
                return true;
            }

            if (!buckets.has(key) && buckets.size >= MAX_TRACKED_KEYS) {
                const oldestKey = buckets.keys().next().value;
                if (oldestKey !== undefined) {
                    buckets.delete(oldestKey);
                }
            }

            recent.push(now);
            buckets.set(key, recent);
            return false;
        },
    };
}

export function getClientIp(request: Request): string {
    const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    return forwarded || request.headers.get("x-real-ip") || "unknown";
}

// Reject cross-site state-changing requests: the Origin (or Referer) must match the request host
export function isSameOrigin(request: Request): boolean {
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    const source = request.headers.get("origin") ?? request.headers.get("referer");

    if (!host || !source) {
        return false;
    }

    try {
        return new URL(source).host === host;
    } catch {
        return false;
    }
}
