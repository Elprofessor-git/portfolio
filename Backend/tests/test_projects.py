import pytest
from httpx import AsyncClient

from tests.conftest import ADMIN_HEADERS, PROJECT_PAYLOAD


async def _create_project(client: AsyncClient, overrides: dict | None = None) -> dict:
    payload = {**PROJECT_PAYLOAD, **(overrides or {})}
    resp = await client.post("/projects", json=payload, headers=ADMIN_HEADERS)
    assert resp.status_code == 201, resp.text
    return resp.json()


# ── 1. Empty list ──────────────────────────────────────────────────────────────

async def test_get_projects_empty(client: AsyncClient):
    resp = await client.get("/projects")
    assert resp.status_code == 200
    body = resp.json()
    assert body["items"] == []
    assert body["total"] == 0
    assert body["has_more"] is False


# ── 2. Status filter ──────────────────────────────────────────────────────────

async def test_get_projects_with_filters(client: AsyncClient):
    await _create_project(client, {"title": "Projet live", "status": "live"})
    await _create_project(client, {"title": "Projet wip", "status": "wip"})

    resp = await client.get("/projects?status=live")
    assert resp.status_code == 200
    body = resp.json()
    assert body["total"] == 1
    assert body["items"][0]["status"] == "live"

    resp_wip = await client.get("/projects?status=wip")
    assert resp_wip.json()["total"] == 1


# ── 3. 404 on unknown slug ────────────────────────────────────────────────────

async def test_get_project_not_found(client: AsyncClient):
    resp = await client.get("/projects/slug-inexistant")
    assert resp.status_code == 404
    body = resp.json()
    assert body["error"] == "project_not_found"
    assert "slug-inexistant" in body["message"]


# ── 4. Create without admin key → 403 ────────────────────────────────────────

async def test_create_project_no_auth(client: AsyncClient):
    resp = await client.post("/projects", json=PROJECT_PAYLOAD)
    assert resp.status_code == 422  # missing X-API-Key header → validation error

    resp_bad = await client.post(
        "/projects",
        json=PROJECT_PAYLOAD,
        headers={"X-API-Key": "mauvaise-cle"},
    )
    assert resp_bad.status_code == 403
    assert resp_bad.json()["error"] == "admin_unauthorized"


# ── 5. Create success → slug generated ───────────────────────────────────────

async def test_create_project_success(client: AsyncClient):
    resp = await client.post("/projects", json=PROJECT_PAYLOAD, headers=ADMIN_HEADERS)
    assert resp.status_code == 201
    body = resp.json()

    assert body["slug"] == "mon-super-projet"
    assert body["title"] == PROJECT_PAYLOAD["title"]
    assert body["status"] == "wip"
    assert isinstance(body["id"], str)
    assert body["created_at"] is not None
    assert body["images"] == []
    assert body["stack"][0]["name"] == "FastAPI"


# ── 6. Duplicate title → slug gets -2 suffix ─────────────────────────────────

async def test_create_project_duplicate_slug(client: AsyncClient):
    first = await _create_project(client, {"title": "Projet dupliqué"})
    second = await _create_project(client, {"title": "Projet dupliqué"})

    assert first["slug"] == "projet-duplique"
    assert second["slug"] == "projet-duplique-2"


# ── 7. Update project ─────────────────────────────────────────────────────────

async def test_update_project(client: AsyncClient):
    created = await _create_project(client)
    project_id = created["id"]

    resp = await client.put(
        f"/projects/{project_id}",
        json={"title": "Titre modifié", "status": "live"},
        headers=ADMIN_HEADERS,
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["title"] == "Titre modifié"
    assert body["status"] == "live"
    assert body["updated_at"] is not None

    # tagline should be unchanged (partial update)
    assert body["tagline"] == PROJECT_PAYLOAD["tagline"]


# ── 8. Delete project → 204, then 404 ────────────────────────────────────────

async def test_delete_project(client: AsyncClient):
    created = await _create_project(client)
    project_id = created["id"]
    slug = created["slug"]

    del_resp = await client.delete(f"/projects/{project_id}", headers=ADMIN_HEADERS)
    assert del_resp.status_code == 204

    get_resp = await client.get(f"/projects/{slug}")
    assert get_resp.status_code == 404
    assert get_resp.json()["error"] == "project_not_found"
