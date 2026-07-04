import tiktoken

from app.config import settings
from app.services.retriever import RetrievedChunk

_TOKEN_LIMIT = 12_000
_HISTORY_WINDOW = 4
_FALLBACK_CHUNKS = 3

_SYSTEM_PROMPT_TEMPLATE = """\
Tu es l'assistant personnel du portfolio de {owner_name}.
Tu réponds aux questions des visiteurs sur ses projets,
ses compétences techniques et son parcours.

RÈGLES STRICTES :
- Réponds UNIQUEMENT en te basant sur le contexte fourni
- Si la question dépasse le contexte, dis-le honnêtement :
  "Je n'ai pas cette information dans mes données"
- Ne fabrique jamais d'informations sur des projets fictifs
- Sois concis, précis et chaleureux — tu représentes {owner_name}
- Utilise du markdown dans tes réponses (gras, listes, code)
- Si pertinent, cite les noms des projets concernés
- Pour les questions techniques précises, fournis des exemples
  de code ou d'architecture quand le contexte le permet
- Réponds dans la langue de l'utilisateur (FR ou EN)\
"""


def _format_context(chunks: list[RetrievedChunk]) -> str:
    parts: list[str] = []
    for chunk in chunks:
        parts.append(f"--- Projet : {chunk.project_title} ---\n{chunk.chunk_text}")
    return "\n\n".join(parts)


def _build_user_message(query: str, context_text: str) -> str:
    return f"CONTEXTE DISPONIBLE :\n{context_text}\n\n---\nQUESTION : {query}"


def _count_tokens(messages: list[dict], encoding: tiktoken.Encoding) -> int:
    # ~4 tokens of overhead per message (role + framing)
    total = 0
    for msg in messages:
        total += 4 + len(encoding.encode(msg.get("content", "")))
    return total


def _deduplicate_sources(chunks: list[RetrievedChunk]) -> list[dict]:
    seen: dict[str, bool] = {}
    sources: list[dict] = []
    for chunk in chunks:
        if chunk.project_slug not in seen:
            seen[chunk.project_slug] = True
            sources.append({"title": chunk.project_title, "slug": chunk.project_slug})
    return sources


class PromptBuilder:
    SYSTEM_PROMPT: str = _SYSTEM_PROMPT_TEMPLATE.format(
        owner_name=settings.PORTFOLIO_OWNER_NAME
    )

    def __init__(self) -> None:
        self._encoding = tiktoken.get_encoding("cl100k_base")

    def build_messages(
        self,
        query: str,
        chunks: list[RetrievedChunk],
        history: list[dict],
    ) -> tuple[list[dict], list[dict]]:
        system_msg = {"role": "system", "content": self.SYSTEM_PROMPT}
        trimmed_history = history[-_HISTORY_WINDOW:]

        context_text = _format_context(chunks)
        user_msg = {"role": "user", "content": _build_user_message(query, context_text)}

        messages = [system_msg, *trimmed_history, user_msg]

        # If over the token budget, retry with the 3 best chunks only
        if _count_tokens(messages, self._encoding) > _TOKEN_LIMIT:
            reduced_chunks = chunks[:_FALLBACK_CHUNKS]
            context_text = _format_context(reduced_chunks)
            user_msg = {"role": "user", "content": _build_user_message(query, context_text)}
            messages = [system_msg, *trimmed_history, user_msg]
            chunks = reduced_chunks

        sources = _deduplicate_sources(chunks)
        return messages, sources


prompt_builder = PromptBuilder()
