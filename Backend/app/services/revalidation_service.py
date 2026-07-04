import logging

import httpx

from app.config import settings

logger = logging.getLogger(__name__)


async def revalidate_nextjs(slug: str) -> None:
    """POST to the Next.js revalidate endpoint to purge the ISR cache for slug."""
    if not settings.NEXTJS_REVALIDATE_URL or not settings.NEXTJS_REVALIDATE_SECRET:
        logger.warning("NEXTJS_REVALIDATE_URL or NEXTJS_REVALIDATE_SECRET not set — skipping revalidation")
        return

    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.post(
                settings.NEXTJS_REVALIDATE_URL,
                json={"slug": slug, "secret": settings.NEXTJS_REVALIDATE_SECRET},
            )
            resp.raise_for_status()
            logger.info("Revalidated Next.js cache for slug=%s status=%s", slug, resp.status_code)
    except httpx.HTTPError as exc:
        # Non-fatal — the cache will expire on its own.
        logger.error("Next.js revalidation failed for slug=%s: %s", slug, exc)
