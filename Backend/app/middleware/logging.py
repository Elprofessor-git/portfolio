import time

import structlog
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

from app.middleware.rate_limiter import get_client_ip


class RequestLoggingMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next) -> Response:
        start = time.perf_counter()
        log = structlog.get_logger()

        log.info(
            "request_started",
            method=request.method,
            path=request.url.path,
            ip=get_client_ip(request),
            user_agent=request.headers.get("user-agent", "")[:100],
        )

        response = await call_next(request)
        duration_ms = round((time.perf_counter() - start) * 1000)

        level = "warning" if response.status_code >= 400 else "info"
        getattr(log, level)(
            "request_completed",
            method=request.method,
            path=request.url.path,
            status=response.status_code,
            duration_ms=duration_ms,
            ip=get_client_ip(request),
        )

        if duration_ms > 5000:
            log.warning(
                "slow_request",
                path=request.url.path,
                duration_ms=duration_ms,
            )

        response.headers["X-Response-Time"] = f"{duration_ms}ms"
        return response
