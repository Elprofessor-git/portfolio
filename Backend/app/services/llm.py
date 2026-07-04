import json
import logging
from typing import AsyncGenerator

from openai import AsyncOpenAI, OpenAIError

from app.config import settings

logger = logging.getLogger(__name__)


class LLMService:
    def __init__(self) -> None:
        self.client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
        self.model = settings.OPENAI_CHAT_MODEL

    async def stream_response(
        self,
        messages: list[dict],
        sources: list[dict],
    ) -> AsyncGenerator[str, None]:
        yield f"data: {json.dumps({'type': 'sources', 'sources': sources})}\n\n"

        try:
            stream = await self.client.chat.completions.create(
                model=self.model,
                messages=messages,
                max_tokens=1500,
                temperature=0.3,
                stream=True,
            )
            async for chunk in stream:
                token = chunk.choices[0].delta.content
                if token:
                    yield f"data: {json.dumps({'type': 'token', 'token': token})}\n\n"

        except OpenAIError as exc:
            logger.error("OpenAI error during stream: %s", exc)
            yield f"data: {json.dumps({'type': 'error', 'message': 'Service temporairement indisponible'})}\n\n"
            return

        yield f"data: {json.dumps({'type': 'done'})}\n\n"

    async def generate_sync(self, messages: list[dict]) -> str:
        response = await self.client.chat.completions.create(
            model=self.model,
            messages=messages,
            max_tokens=1500,
            temperature=0.3,
            stream=False,
        )
        return response.choices[0].message.content or ""


llm = LLMService()
