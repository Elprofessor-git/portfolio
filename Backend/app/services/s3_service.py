"""
⚠️ MASQUÉ — ancien stockage AWS S3, conservé pour un éventuel retour.

Le stockage actif est Supabase (voir `storage_service.py`).
Pour réactiver AWS S3 :
  1. dans les routers, remplacer `from app.services.storage_service import storage`
     par `from app.services.s3_service import s3`
  2. déclarer AWS_* / S3_* dans l'environnement
  3. (option) exécuter `python scripts/setup-s3.py`
"""
import re
from dataclasses import dataclass
from uuid import uuid4

import boto3
from botocore.exceptions import ClientError

from app.config import settings

ALLOWED_CONTENT_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
}


def _sanitize_filename(filename: str) -> str:
    name = filename.strip()
    name = re.sub(r"\s+", "_", name)
    name = re.sub(r"[^\w.\-]", "", name)
    return name or "file"


@dataclass
class PresignedUpload:
    url: str
    fields: dict
    key: str
    public_url: str


class S3Service:
    def __init__(self) -> None:
        self.client = boto3.client(
            "s3",
            region_name=settings.AWS_REGION,
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
        )
        self.bucket = settings.S3_BUCKET_NAME

    def generate_presigned_upload(
        self,
        filename: str,
        content_type: str,
        folder: str = "projects",
    ) -> PresignedUpload:
        if content_type not in ALLOWED_CONTENT_TYPES:
            raise ValueError(f"Type de fichier non autorisé : {content_type}")

        key = f"{folder}/{uuid4().hex}/{_sanitize_filename(filename)}"
        max_bytes = settings.MAX_FILE_SIZE_MB * 1024 * 1024

        response = self.client.generate_presigned_post(
            Bucket=self.bucket,
            Key=key,
            Fields={"Content-Type": content_type},
            Conditions=[
                ["content-length-range", 1, max_bytes],
                {"Content-Type": content_type},
            ],
            ExpiresIn=300,
        )

        return PresignedUpload(
            url=response["url"],
            fields=response["fields"],
            key=key,
            public_url=self.get_public_url(key),
        )

    async def delete_file(self, key: str) -> bool:
        try:
            self.client.delete_object(Bucket=self.bucket, Key=key)
            return True
        except ClientError:
            return False

    def get_public_url(self, key: str) -> str:
        base = settings.S3_PUBLIC_URL.format(
            bucket=self.bucket,
            region=settings.AWS_REGION,
        )
        return f"{base}/{key}"

    async def copy_file(self, source_key: str, dest_key: str) -> None:
        self.client.copy_object(
            Bucket=self.bucket,
            CopySource={"Bucket": self.bucket, "Key": source_key},
            Key=dest_key,
        )


s3 = S3Service()
