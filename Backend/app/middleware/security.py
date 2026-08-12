from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

from app.config import settings


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next) -> Response:
        response = await call_next(request)

        response.headers.update({
            "X-Content-Type-Options": "nosniff",
            "X-Frame-Options":        settings.SECURITY_X_FRAME_OPTIONS,
            "X-XSS-Protection":       "1; mode=block",
            "Referrer-Policy":        settings.SECURITY_REFERRER_POLICY,
            "Permissions-Policy":     settings.SECURITY_PERMISSIONS_POLICY,
            "Strict-Transport-Security": (
                f"max-age={settings.SECURITY_HSTS_MAX_AGE}; includeSubDomains"
                if settings.ENVIRONMENT == "production" else ""
            ),
            "Content-Security-Policy": (
                settings.SECURITY_CSP or (
                    "default-src 'self'; "
                    # connect-src autorise le PUT navigateur → Supabase Storage
                    "connect-src 'self' https://api.openai.com https://*.supabase.co; "
                    "img-src 'self' data: https://*.supabase.co;"
                )
                if settings.ENVIRONMENT == "production" else ""
            ),
        })

        # Retire les headers qui révèlent l'infra
        for header in ("Server", "X-Powered-By"):
            try:
                del response.headers[header]
            except KeyError:
                pass

        return response


class RequestSizeLimitMiddleware(BaseHTTPMiddleware):
    MAX_BODY_SIZE = 10 * 1024 * 1024  # 10 MB — limite globale

    ROUTE_LIMITS: dict[str, int] = {
        "/rag/query":    2_048,   # 2 KB  — query texte uniquement
        "/projects":    50_000,   # 50 KB — MDX complet
        "/admin/upload":   100,   # 100 B — juste le filename (presign)
    }

    async def dispatch(self, request: Request, call_next) -> Response:
        content_length = request.headers.get("content-length")
        if content_length:
            size = int(content_length)
            route_max = self._get_route_limit(request.url.path)
            if size > route_max:
                label = (
                    f"{route_max // 1024}KB"
                    if route_max >= 1024
                    else f"{route_max}B"
                )
                return JSONResponse(
                    {
                        "error":   "payload_too_large",
                        "message": f"Corps de requête trop grand (max {label})",
                    },
                    status_code=413,
                )
        return await call_next(request)

    def _get_route_limit(self, path: str) -> int:
        for route, limit in self.ROUTE_LIMITS.items():
            if path.startswith(route):
                return limit
        return self.MAX_BODY_SIZE
