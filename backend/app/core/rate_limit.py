"""Thread-safe in-memory sliding-window rate limiter for auth endpoints.

Note: Suitable for single-worker dev/MVP deployments. For multi-worker or
horizontally scaled production deployments, replace with Redis-backed counters.
"""

from collections import defaultdict, deque
import threading
import time

from fastapi import HTTPException, Request, status

from app.config import settings


class SlidingWindowRateLimiter:
    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    def check(self, key: str, max_requests: int, window_seconds: int) -> None:
        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            bucket = self._hits[key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            if len(bucket) >= max_requests:
                retry_after = max(1, int(window_seconds - (now - bucket[0])) + 1)
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Too many attempts. Please wait before trying again.",
                    headers={"Retry-After": str(retry_after)},
                )
            bucket.append(now)

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()


auth_rate_limiter = SlidingWindowRateLimiter()


def enforce_auth_rate_limit(request: Request, scope: str) -> None:
    client_ip = request.client.host if request.client else "unknown"
    auth_rate_limiter.check(
        key=f"{scope}:{client_ip}",
        max_requests=settings.rate_limit_auth_max,
        window_seconds=settings.rate_limit_window_seconds,
    )
