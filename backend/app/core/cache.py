import threading
import time
from typing import Any, Optional, Tuple


class TTLCache:
    """Thread-safe in-memory TTL cache for API responses."""

    def __init__(self, ttl_seconds: int = 600, max_size: int = 512) -> None:
        self._ttl = ttl_seconds
        self._max_size = max_size
        self._store: dict[str, Tuple[float, Any]] = {}
        self._lock = threading.Lock()

    def get(self, key: str) -> Optional[Any]:
        now = time.monotonic()
        with self._lock:
            entry = self._store.get(key)
            if entry is None:
                return None
            expires_at, value = entry
            if now >= expires_at:
                del self._store[key]
                return None
            return value

    def set(self, key: str, value: Any, ttl_seconds: Optional[int] = None) -> None:
        ttl = self._ttl if ttl_seconds is None else ttl_seconds
        expires_at = time.monotonic() + ttl
        with self._lock:
            if len(self._store) >= self._max_size and key not in self._store:
                self._evict_expired_or_oldest(time.monotonic())
            self._store[key] = (expires_at, value)

    def _evict_expired_or_oldest(self, now: float) -> None:
        expired = [k for k, (exp, _) in self._store.items() if now >= exp]
        for k in expired:
            del self._store[k]
        if len(self._store) >= self._max_size:
            oldest_key = min(self._store.items(), key=lambda item: item[1][0])[0]
            del self._store[oldest_key]

    def clear(self) -> None:
        with self._lock:
            self._store.clear()

    def size(self) -> int:
        now = time.monotonic()
        with self._lock:
            expired = [k for k, (exp, _) in self._store.items() if now >= exp]
            for k in expired:
                del self._store[k]
            return len(self._store)


api_cache = TTLCache(ttl_seconds=600, max_size=512)
