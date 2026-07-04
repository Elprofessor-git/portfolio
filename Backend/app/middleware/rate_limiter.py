from fastapi import Request
from slowapi import Limiter, _rate_limit_exceeded_handler  # noqa: F401 (re-exported)
from slowapi.errors import RateLimitExceeded  # noqa: F401 (re-exported)
from slowapi.util import get_remote_address  # noqa: F401


def get_client_ip(request: Request) -> str:
    # Priorité : X-Forwarded-For (derrière nginx/proxy), X-Real-IP, puis client direct
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0].strip()
    real_ip = request.headers.get("X-Real-IP")
    if real_ip:
        return real_ip
    return request.client.host if request.client else "unknown"


limiter = Limiter(
    key_func=get_client_ip,
    default_limits=["200/hour"],  # fallback global — remplacé par les limites par endpoint
    storage_uri="memory://",       # Redis en prod : "redis://localhost:6379/0"
)
