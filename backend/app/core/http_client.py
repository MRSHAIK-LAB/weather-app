import asyncio
import logging
import time
from typing import Any, Dict, Optional

import httpx

from app.core.config import get_settings
from app.core.exceptions import AppError

logger = logging.getLogger(__name__)

_nominatim_lock = asyncio.Lock()
_last_nominatim_call: float = 0.0

NOMINATIM_USER_AGENT = (
    "PMAcceleratorWeatherApp/1.0 (https://github.com/MRSHAIK-LAB/weather-app-pm-accelerator)"
)


async def throttle_nominatim() -> None:
    """Enforce Nominatim usage policy: maximum 1 request per second."""
    global _last_nominatim_call
    async with _nominatim_lock:
        now = time.monotonic()
        elapsed = now - _last_nominatim_call
        if elapsed < 1.05:
            await asyncio.sleep(1.05 - elapsed)
        _last_nominatim_call = time.monotonic()


async def fetch_json(
    url: str,
    *,
    params: Optional[Dict[str, Any]] = None,
    headers: Optional[Dict[str, str]] = None,
    timeout: Optional[float] = None,
    retries: int = 2,
    service_name: str = "External API",
) -> Any:
    """Perform an async GET request with timeout and exponential backoff retries."""
    settings = get_settings()
    req_timeout = timeout or settings.HTTP_TIMEOUT_SECONDS
    last_exc: Optional[Exception] = None

    async with httpx.AsyncClient(timeout=req_timeout) as client:
        for attempt in range(retries + 1):
            try:
                response = await client.get(url, params=params, headers=headers)
                if response.status_code in (429, 500, 502, 503, 504) and attempt < retries:
                    await asyncio.sleep(0.4 * (2**attempt))
                    continue
                response.raise_for_status()
                return response.json()
            except httpx.TimeoutException as exc:
                last_exc = exc
                logger.warning("%s timeout on attempt %d: %s", service_name, attempt + 1, exc)
                if attempt < retries:
                    await asyncio.sleep(0.4 * (2**attempt))
            except httpx.HTTPStatusError as exc:
                status = exc.response.status_code
                logger.warning("%s HTTP %d: %s", service_name, status, exc.response.text[:200])
                raise AppError(
                    502,
                    f"{service_name} error",
                    f"{service_name} returned status {status}. Please try again shortly.",
                ) from exc
            except httpx.RequestError as exc:
                last_exc = exc
                logger.warning("%s request error on attempt %d: %s", service_name, attempt + 1, exc)
                if attempt < retries:
                    await asyncio.sleep(0.4 * (2**attempt))

    raise AppError(
        504,
        f"{service_name} unavailable",
        f"Timed out or failed to reach {service_name}. Please retry.",
    ) from last_exc


async def post_json(
    url: str,
    *,
    json_body: Dict[str, Any],
    headers: Optional[Dict[str, str]] = None,
    timeout: float = 15.0,
    service_name: str = "External API",
) -> Any:
    """Perform an async POST request with JSON payload."""
    async with httpx.AsyncClient(timeout=timeout) as client:
        try:
            response = await client.post(url, json=json_body, headers=headers)
            response.raise_for_status()
            return response.json()
        except httpx.TimeoutException as exc:
            raise AppError(504, f"{service_name} timeout", f"{service_name} timed out.") from exc
        except httpx.HTTPStatusError as exc:
            raise AppError(
                502,
                f"{service_name} error",
                f"{service_name} returned status {exc.response.status_code}.",
            ) from exc
        except httpx.RequestError as exc:
            raise AppError(502, f"{service_name} error", f"Failed to reach {service_name}.") from exc
