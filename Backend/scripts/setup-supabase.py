"""
Configure le bucket Supabase Storage au premier déploiement.
Run from backend/: python scripts/setup-supabase.py
Or: make setup-supabase

Prérequis : SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY dans l'environnement.
"""
import os
import sys

import httpx

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from app.config import settings


def main() -> None:
    bucket = settings.SUPABASE_BUCKET

    if not settings.SUPABASE_URL or not settings.SUPABASE_SERVICE_ROLE_KEY:
        print("✗ SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY non définis dans .env")
        sys.exit(1)

    base = f"{settings.SUPABASE_URL.rstrip('/')}/storage/v1"
    headers = {
        "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}",
        "Content-Type": "application/json",
    }

    print(f"\nConfiguration du bucket Supabase « {bucket} »\n")

    resp = httpx.get(f"{base}/bucket/{bucket}", headers=headers)
    if resp.status_code == 200:
        print(f"✓ Bucket « {bucket} » existe déjà")
        sys.exit(0)

    if resp.status_code == 404:
        resp = httpx.post(
            f"{base}/bucket",
            headers=headers,
            json={"id": bucket, "name": bucket, "public": True},
        )
        if resp.status_code in (200, 201):
            print(f"✓ Bucket « {bucket} » créé (public)")
            sys.exit(0)
        print(f"✗ Création échouée ({resp.status_code}): {resp.text[:300]}")
        sys.exit(1)

    # Bucket trouvé mais statut inattendu → force public
    resp = httpx.put(
        f"{base}/bucket/{bucket}", headers=headers, json={"public": True}
    )
    if resp.status_code == 200:
        print(f"✓ Bucket « {bucket} » passé en accès public")
        sys.exit(0)

    print(f"✗ Mise à jour échouée ({resp.status_code}): {resp.text[:300]}")
    sys.exit(1)


if __name__ == "__main__":
    main()