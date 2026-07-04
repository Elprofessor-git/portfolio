import re

import tiktoken
from openai import AsyncOpenAI
from tenacity import retry, stop_after_attempt, wait_exponential

from app.config import settings


class EmbedderService:
    def __init__(self):
        self.client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
        self.model = settings.OPENAI_EMBEDDING_MODEL
        self.max_tokens = 8191
        self.encoding = tiktoken.get_encoding("cl100k_base")

    def _clean_text(self, text: str) -> str:
        text = text.strip()
        text = re.sub(r"\s+", " ", text)
        return text

    def _truncate(self, text: str) -> str:
        tokens = self.encoding.encode(text)
        if len(tokens) > self.max_tokens:
            tokens = tokens[: self.max_tokens - 10]
            text = self.encoding.decode(tokens)
        return text

    @retry(
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=1, min=1, max=4),
        reraise=True,
    )
    async def embed_text(self, text: str) -> list[float]:
        text = self._clean_text(text)
        text = self._truncate(text)
        response = await self.client.embeddings.create(
            model=self.model,
            input=text,
            encoding_format="float",
        )
        return response.data[0].embedding

    @retry(
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=1, min=1, max=4),
        reraise=True,
    )
    async def embed_batch(self, texts: list[str]) -> list[list[float]]:
        if len(texts) > 100:
            mid = len(texts) // 2
            left = await self.embed_batch(texts[:mid])
            right = await self.embed_batch(texts[mid:])
            return left + right

        response = await self.client.embeddings.create(
            model=self.model,
            input=texts,
            encoding_format="float",
        )
        ordered = sorted(response.data, key=lambda d: d.index)
        return [d.embedding for d in ordered]

    async def embed_query(self, query: str) -> list[float]:
        prefixed = f"query: {query}"
        return await self.embed_text(prefixed)


embedder = EmbedderService()
