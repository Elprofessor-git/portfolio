import re
from dataclasses import dataclass, field

import tiktoken

from app.models.project import Project


@dataclass
class ChunkData:
    chunk_text: str
    chunk_index: int
    metadata: dict = field(default_factory=dict)


class ChunkerService:
    CHUNK_SIZE = 400
    CHUNK_OVERLAP = 50

    def __init__(self):
        self.encoding = tiktoken.get_encoding("cl100k_base")

    def _token_count(self, text: str) -> int:
        return len(self.encoding.encode(text))

    def _clean_mdx(self, text: str) -> str:
        # Remove import/export statements common in MDX
        text = re.sub(r"^(import|export)\s[^\n]*$", "", text, flags=re.MULTILINE)
        # Remove self-closing JSX custom components: <ComponentName ... />
        text = re.sub(r"<[A-Z][a-zA-Z0-9]*[^>]*/\s*>", "", text)
        # Remove opening JSX custom component tags (keep inner text)
        text = re.sub(r"<[A-Z][a-zA-Z0-9]*[^>]*>", "", text)
        # Remove closing JSX custom component tags
        text = re.sub(r"</[A-Z][a-zA-Z0-9]*\s*>", "", text)
        # Remove JSX expressions
        text = re.sub(r"\{[^}]*\}", "", text)
        # Collapse extra blank lines
        text = re.sub(r"\n{3,}", "\n\n", text)
        return text.strip()

    def _parse_sections(self, content: str) -> list[dict]:
        """Split content into sections delimited by H2/H3 headings."""
        lines = content.splitlines()
        sections: list[dict] = []
        current_heading: str | None = None
        current_lines: list[str] = []

        for line in lines:
            m = re.match(r"^(#{2,3})\s+(.+)$", line)
            if m:
                if current_lines or current_heading is not None:
                    sections.append({
                        "heading": current_heading,
                        "content": "\n".join(current_lines).strip(),
                    })
                current_heading = m.group(2).strip()
                current_lines = []
            else:
                current_lines.append(line)

        if current_lines or current_heading is not None:
            sections.append({
                "heading": current_heading,
                "content": "\n".join(current_lines).strip(),
            })

        return [s for s in sections if s["content"] or s["heading"]]

    def _split_with_overlap(self, text: str) -> list[str]:
        """Sliding-window split by paragraphs with token overlap."""
        paragraphs = [p.strip() for p in re.split(r"\n\n+", text) if p.strip()]
        if not paragraphs:
            return []

        para_tokens = [self._token_count(p) for p in paragraphs]
        chunks: list[str] = []
        start = 0

        while start < len(paragraphs):
            end = start
            total = 0

            while end < len(paragraphs) and total + para_tokens[end] <= self.CHUNK_SIZE:
                total += para_tokens[end]
                end += 1

            # Single paragraph exceeds CHUNK_SIZE — include it to guarantee progress
            if end == start:
                end = start + 1

            chunks.append("\n\n".join(paragraphs[start:end]))

            # Find overlap: trailing paragraphs that fit within CHUNK_OVERLAP tokens
            overlap_start = end
            overlap_tokens = 0
            for i in range(end - 1, start - 1, -1):
                if overlap_tokens + para_tokens[i] <= self.CHUNK_OVERLAP:
                    overlap_tokens += para_tokens[i]
                    overlap_start = i
                else:
                    break

            # Always advance by at least one paragraph to avoid infinite loops
            start = max(start + 1, overlap_start)

        return chunks

    def _stack_name(self, entry: dict | object) -> str:
        # project.stack is JSONB (list[dict]) from ORM, list[TechStack] from Pydantic
        return entry.get("name", "") if isinstance(entry, dict) else getattr(entry, "name", "")

    def chunk_project(self, project: Project) -> list[ChunkData]:
        chunks: list[ChunkData] = []
        idx = 0

        stack_names = ", ".join(
            self._stack_name(s) for s in (project.stack or [])
        )
        tags = ", ".join(project.tags or [])

        metadata_text = (
            f"Projet : {project.title}\n"
            f"Description : {project.description or ''}\n"
            f"Stack : {stack_names}\n"
            f"Tags : {tags}\n"
            f"Statut : {project.status}"
        )
        chunks.append(ChunkData(
            chunk_text=metadata_text,
            chunk_index=idx,
            metadata={
                "section": "metadata",
                "heading": None,
                "project_title": project.title,
            },
        ))
        idx += 1

        if not project.content:
            return chunks

        cleaned = self._clean_mdx(project.content)
        sections = self._parse_sections(cleaned)

        for section in sections:
            heading: str | None = section["heading"]
            content: str = section["content"]
            section_label = heading if heading else "intro"

            if not content:
                continue

            def make_chunk_text(body: str) -> str:
                return f"{heading}\n\n{body}" if heading else body

            if self._token_count(content) <= self.CHUNK_SIZE:
                chunk_text = make_chunk_text(content)
                chunks.append(ChunkData(
                    chunk_text=chunk_text,
                    chunk_index=idx,
                    metadata={
                        "section": section_label,
                        "heading": heading,
                        "char_count": len(chunk_text),
                        "project_title": project.title,
                        "project_slug": project.slug,
                    },
                ))
                idx += 1
            else:
                for sub in self._split_with_overlap(content):
                    chunk_text = make_chunk_text(sub)
                    chunks.append(ChunkData(
                        chunk_text=chunk_text,
                        chunk_index=idx,
                        metadata={
                            "section": section_label,
                            "heading": heading,
                            "char_count": len(chunk_text),
                            "project_title": project.title,
                            "project_slug": project.slug,
                        },
                    ))
                    idx += 1

        return chunks


chunker = ChunkerService()
