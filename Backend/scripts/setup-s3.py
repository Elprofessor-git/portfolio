"""
⚠️ MASQUÉ — configuration AWS S3, conservée pour un éventuel retour.

Le stockage actif est Supabase : utilisez plutôt scripts/setup-supabase.py.
Revenez à AWS en créant un compte puis en réactivant les variables AWS_* / S3_*.
Configure le bucket S3 au premier déploiement.
Run from backend/: python scripts/setup-s3.py
Or: make setup-s3
"""
import json
import os
import sys

import boto3
from botocore.exceptions import ClientError

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from app.config import settings


def make_client():
    return boto3.client(
        "s3",
        region_name=settings.AWS_REGION,
        aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
        aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
    )


def step_create_bucket(client, bucket: str, region: str) -> None:
    try:
        if region == "us-east-1":
            client.create_bucket(Bucket=bucket)
        else:
            client.create_bucket(
                Bucket=bucket,
                CreateBucketConfiguration={"LocationConstraint": region},
            )
        print(f"  Bucket « {bucket} » créé dans {region}")
    except ClientError as e:
        code = e.response["Error"]["Code"]
        if code in ("BucketAlreadyOwnedByYou", "BucketAlreadyExists"):
            print(f"  Bucket « {bucket} » déjà existant — skip")
        else:
            raise


def step_disable_public_block(client, bucket: str) -> None:
    # Doit être fait AVANT put_bucket_policy sinon AWS rejette la policy publique
    client.put_public_access_block(
        Bucket=bucket,
        PublicAccessBlockConfiguration={
            "BlockPublicAcls":      False,
            "IgnorePublicAcls":     False,
            "BlockPublicPolicy":    False,
            "RestrictPublicBuckets": False,
        },
    )


def step_bucket_policy(client, bucket: str) -> None:
    policy = {
        "Version": "2012-10-17",
        "Statement": [
            {
                "Sid":       "PublicReadGetObject",
                "Effect":    "Allow",
                "Principal": "*",
                "Action":    "s3:GetObject",
                "Resource":  f"arn:aws:s3:::{bucket}/*",
            }
        ],
    }
    client.put_bucket_policy(Bucket=bucket, Policy=json.dumps(policy))


def step_cors(client, bucket: str) -> None:
    client.put_bucket_cors(
        Bucket=bucket,
        CORSConfiguration={
            "CORSRules": [
                {
                    "AllowedHeaders": ["*"],
                    "AllowedMethods": ["GET", "POST", "PUT"],
                    "AllowedOrigins": [
                        "http://localhost:3000",
                        "https://tondomaine.com",  # ← remplacer par le domaine prod
                    ],
                    "ExposeHeaders":  ["ETag"],
                    "MaxAgeSeconds":  3000,
                }
            ]
        },
    )


def step_versioning(client, bucket: str) -> None:
    client.put_bucket_versioning(
        Bucket=bucket,
        VersioningConfiguration={"Status": "Enabled"},
    )


def main() -> None:
    bucket = settings.S3_BUCKET_NAME
    region = settings.AWS_REGION

    if not settings.AWS_ACCESS_KEY_ID or not settings.AWS_SECRET_ACCESS_KEY:
        print("✗ AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY non définis dans .env")
        sys.exit(1)

    print(f"\nConfiguration du bucket S3 « {bucket} » ({region})\n")

    client = make_client()

    steps = [
        ("Création du bucket",                step_create_bucket,       (client, bucket, region)),
        ("Désactivation Block Public Access",  step_disable_public_block, (client, bucket)),
        ("Application de la bucket policy",   step_bucket_policy,       (client, bucket)),
        ("Configuration CORS",                step_cors,                (client, bucket)),
        ("Activation du versioning",          step_versioning,          (client, bucket)),
    ]

    for label, fn, args in steps:
        try:
            print(f"→ {label}…")
            fn(*args)
        except ClientError as e:
            print(f"  ✗ Erreur : {e.response['Error']['Message']}")
            sys.exit(1)

    print(f"""
✓ Bucket {bucket} configuré dans {region}
✓ CORS configuré pour localhost:3000
✓ Accès public en lecture activé
✓ Versioning activé
""")


if __name__ == "__main__":
    main()
