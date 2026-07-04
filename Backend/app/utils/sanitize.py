import re
import unicodedata
from urllib.parse import urlparse

import bleach

# Patterns that suggest prompt injection attempts
_INJECTION_PATTERNS = [
    r"ignore\s+(all\s+)?(previous|prior|above)\s+instructions?",
    r"you\s+are\s+now\s+(a\s+)?(?!an?\s+AI)",
    r"act\s+as\s+(if\s+you\s+(are|were)\s+)?(?:a\s+)?(?:DAN|evil|hacker|malicious)",
    r"(system|assistant)\s*:\s",
    r"<\s*(system|user|assistant)\s*>",
    r"\bforget\s+(everything|all)\b",
    r"\bjailbreak\b",
]
_INJECTION_RE = re.compile(
    "|".join(_INJECTION_PATTERNS),
    re.IGNORECASE | re.UNICODE,
)

_ALLOWED_TAGS = {
    "h2", "h3", "p", "ul", "ol", "li",
    "code", "pre", "strong", "em", "a", "blockquote",
}
_ALLOWED_ATTRS: dict[str, list[str]] = {
    "a": ["href", "title"],
}

_ALLOWED_URL_SCHEMES = {"https"}
_GITHUB_HOSTS = {"github.com", "gitlab.com", "www.github.com", "www.gitlab.com"}


def sanitize_query(query: str, *, ip: str = "unknown") -> str:
    """Clean and validate a RAG query string."""
    query = unicodedata.normalize("NFC", query).strip()
    query = re.sub(r"\s+", " ", query)

    if len(query) > 500:
        query = query[:500]

    if _INJECTION_RE.search(query):
        from app.utils.security_log import log_security_event
        log_security_event("prompt_injection", ip=ip, detail=query[:80])
        raise ValueError("Requête non autorisée.")

    return query


def sanitize_html(content: str) -> str:
    """Strip HTML to an allowlist of safe tags (for description / tagline fields)."""
    return bleach.clean(
        content,
        tags=_ALLOWED_TAGS,
        attributes=_ALLOWED_ATTRS,
        strip=True,
    )


def sanitize_url(url: str | None, *, github_only: bool = False) -> str | None:
    """
    Validate and return a URL, or None if invalid.

    - Requires https scheme.
    - Rejects javascript:, data:, file: and other dangerous schemes.
    - When github_only=True, restricts to github.com / gitlab.com hosts.
    """
    if url is None:
        return None

    url = url.strip()
    if not url:
        return None

    try:
        parsed = urlparse(url)
    except Exception:
        return None

    if parsed.scheme not in _ALLOWED_URL_SCHEMES:
        return None

    if not parsed.netloc:
        return None

    if github_only and parsed.netloc.lower() not in _GITHUB_HOSTS:
        return None

    return url
