from fastapi import Request
from fastapi.responses import JSONResponse


class ProjectNotFound(Exception):
    code = "project_not_found"

    def __init__(self, id_or_slug: str) -> None:
        self.id_or_slug = id_or_slug
        self.message = f"Aucun projet trouvé avec l'identifiant « {id_or_slug} »"
        super().__init__(self.message)


class SlugAlreadyExists(Exception):
    code = "slug_already_exists"

    def __init__(self, slug: str) -> None:
        self.slug = slug
        self.message = f"Le slug « {slug} » est déjà utilisé par un autre projet"
        super().__init__(self.message)


class InvalidProjectStatus(Exception):
    code = "invalid_project_status"

    def __init__(self, status: str) -> None:
        self.status = status
        self.message = (
            f"Statut « {status} » invalide. "
            "Valeurs acceptées : live, wip, archived"
        )
        super().__init__(self.message)


class AdminUnauthorized(Exception):
    code = "admin_unauthorized"
    message = "Clé API invalide ou absente"

    def __init__(self) -> None:
        super().__init__(self.message)


# ── Handlers ──────────────────────────────────────────────────────────────────

async def project_not_found_handler(request: Request, exc: ProjectNotFound) -> JSONResponse:
    return JSONResponse(
        status_code=404,
        content={"error": exc.code, "message": exc.message},
    )


async def slug_already_exists_handler(request: Request, exc: SlugAlreadyExists) -> JSONResponse:
    return JSONResponse(
        status_code=409,
        content={"error": exc.code, "message": exc.message},
    )


async def invalid_project_status_handler(
    request: Request, exc: InvalidProjectStatus
) -> JSONResponse:
    return JSONResponse(
        status_code=422,
        content={"error": exc.code, "message": exc.message},
    )


async def admin_unauthorized_handler(
    request: Request, exc: AdminUnauthorized
) -> JSONResponse:
    return JSONResponse(
        status_code=403,
        content={"error": exc.code, "message": exc.message},
    )
