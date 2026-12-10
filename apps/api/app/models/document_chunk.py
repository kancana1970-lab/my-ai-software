from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy import String
from pgvector.sqlalchemy import Vector
from app.core.database import Base


class DocumentChunk(Base):
    __tablename__ = "document_chunks"

    id: Mapped[int] = mapped_column(primary_key=True)
    content: Mapped[str] = mapped_column(String, nullable=False)
    embedding: Mapped[Vector] = mapped_column(Vector(3072), nullable=False)  # Gemini 3072-dim
    source: Mapped[str | None] = mapped_column(String, nullable=True)  # filename
    chunk_index: Mapped[int] = mapped_column(nullable=False)
    char_count: Mapped[int] = mapped_column(nullable=False)