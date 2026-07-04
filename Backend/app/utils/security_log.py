from datetime import UTC, datetime

import structlog


def log_security_event(event: str, ip: str, detail: str = "") -> None:
    """
    Centralized security audit log.

    event examples: "rate_limit", "invalid_api_key",
                    "prompt_injection", "large_payload"
    """
    structlog.get_logger().warning(
        "security_event",
        security_event=event,
        ip=ip,
        detail=detail,
        timestamp=datetime.now(UTC).isoformat(),
    )
