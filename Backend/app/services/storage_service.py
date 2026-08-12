"""
Service de stockage via Supabase Storage (remplace AWS S3).

Même contrat API que l'ancien `s3_service.py` (présignet → upload direct
navigateur → Supabase → confirmation), ce qui permet d'échanger les deux
implémentations sans toucher aux routers.

Flux d'upload (identique à S3 presigned POST) :
   1. génération d'une URL signée d'upload  →  s3_service/upload.py:presign
      POST {SUPABASE_URL}/storage/v1/object/upload/sign/{bucket}/{key}
      → { "url": "/object/upload/sign/{bucket}/{key}?token=<jwt>" }
   2. le navigateur fait un PUT direct sur l'URL signée (fichier brut,
      header Content-Type = type du fichier, token dans l'URL)
   3. confirmation serveur via object/info

⚠️ AWS S3 est conservé dans `s3_service.py` pour un éventuel retour.
"""
import re
import urllib.parse
from dataclasses import dataclass
from uuid import uuid4

import httpx

from app.config import settings

ALLOWED_CONTENT_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
}


class StorageError(Exception):
    """Erreur d'accès au stockage Supabase."""


def _sanitize_filename(filename: str) -> str:
    name = filename.strip()
    name = re.sub(r"\s+", "_", name)
    name = re.sub(r"[^\w.\-]", "", name)
    return name or "file"


@dataclass
class PresignedUpload:
    url: str        # URL complète à utiliser en PUT (token inclus)
    fields: dict    # token d'upload signé
    key: str        # chemin dans le bucket
    public_url: str


class SupabaseStorageService:
    def __init__(self) -> None:
        self.bucket = settings.SUPABASE_BUCKET
        self.timeout = httpx.Timeout(30.0)

    # ── Helpers ──────────────────────────────────────────────────────────────

    @property
    def base(self) -> str:
        return f"{settings.SUPABASE_URL.rstrip('/')}/storage/v1"

    def _headers(self) -> dict:
        return {
            "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}",
        }

    def _configured(self) -> bool:
        return bool(
            settings.SUPABASE_URL and settings.SUPABASE_SERVICE_ROLE_KEY
        )

    def get_public_url(self, key: str) -> str:
        return (
            f"{self.base}/object/public/{self.bucket}/{key.lstrip('/')}"
        )

    def extract_key(self, key_or_url: str) -> str:
        """Reconstruit la clé bucket à partir d'une URL publique Supabase ou
        d'une clé brute (préfixe /storage/v1/... retiré le cas échéant)."""
        public_prefix = (
            f"{settings.SUPABASE_URL.rstrip('/')}"
            f"/storage/v1/object/public/{self.bucket}/"
        )
        for prefix in (public_prefix,):
            if key_or_url.startswith(prefix):
                return key_or_url[len(prefix):]
        # clé relative commençant par /storage/v1/... (bug / serveur)
        marker = "/storage/v1/object/public/"
        if marker in key_or_url:
            return key_or_url.rsplit(marker, 1)[-1]
        return key_or_url.lstrip("/")

    # ── Opérations ───────────────────────────────────────────────────────────

    async def generate_presigned_upload(
        self,
        filename: str,
        content_type: str,
        folder: str = "projects",
    ) -> PresignedUpload:
        if not self._configured():
            raise StorageError(
                "SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY non configurés"
            )
        if content_type not in ALLOWED_CONTENT_TYPES:
            raise ValueError(f"Type de fichier non autorisé : {content_type}")

        key = f"{folder}/{uuid4().hex}/{_sanitize_filename(filename)}"

        sign_url = f"{self.base}/object/upload/sign/{self.bucket}/{key}"
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            resp = await client.post(
                sign_url,
                headers={**self._headers(), "Content-Type": content_type},
            )
        if resp.status_code != 200:
            raise StorageError(
                f"Génération d'URL signée échouée "
                f"({resp.status_code}): {resp.text[:200]}"
            )

        relative = (resp.json() or {}).get("url", "")
        if relative.startswith("/"):
            url = f"{settings.SUPABASE_URL.rstrip('/')}/storage/v1{relative}"
        else:
            url = relative
        token = urllib.parse.parse_qs(
            urllib.parse.urlparse(url).query
        ).get("token", [""])[0]

        return PresignedUpload(
            url=url,
            fields={"token": token},
            key=key,
            public_url=self.get_public_url(key),
        )

    async def object_exists(self, key: str) -> bool:
        """Vérifie qu'un objet existe (utilisé au confirm)."""
        if not self._configured():
            return False
        url = f"{self.base}/object/info/{self.bucket}/{key}"
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            resp = await client.post(url, headers=self._headers())
        return resp.status_code == 200

    async def delete_file(self, key: str) -> bool:
        if not self._configured():
            return False
        storage_key = self.extract_key(key)
        url = f"{self.base}/object/{self.bucket}/{storage_key}"
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            resp = await client.delete(url, headers=self._headers())
        # 404 = objet déjà absent → considéré comme un succès
        return resp.status_code in (200, 202, 404)

    async def copy_file(self, source_key: str, dest_key: str) -> None:
        if not self._configured():
            raise StorageError(
                "SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY non configurés"
            )
        url = f"{self.base}/object/copy"
        payload = {
            "bucketId": self.bucket,
            "sourceKey": self.extract_key(source_key),
            "destinationKey": dest_key,
        }
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            resp = await client.post(
                url, headers=self._headers(), json=payload
            )
        if resp.status_code not in (200, 201, 202):
            raise StorageError(f"Copie d'objet échouée ({resp.status_code})")

    async def check_bucket(self) -> bool:
        """Health check : le bucket existe-t-il ?"""
        if not self._configured():
            return False
        url = f"{settings.SUPABASE_URL.rstrip('/')}/storage/v1/bucket/{self.bucket}"
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(url, headers=self._headers())
        return resp.status_code == 200


storage = SupabaseStorageService()