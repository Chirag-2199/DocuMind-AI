
"""
Local filesystem document storage.
No Supabase, cloud storage, or external credentials required.
"""

import mimetypes
import os
import re
from pathlib import Path
from typing import Any, Dict, List, Optional

from app.config import get_logger

logger = get_logger("documind.services.storage")

# Storage location is relative to the backend working directory.
STORAGE_ROOT = Path(
    os.getenv("DOCUMENT_STORAGE_PATH", "./local_data/documents")
).resolve()


class LocalStorageManager:
    """Stores and manages uploaded documents on the local filesystem."""

    def __init__(self, root: Path = STORAGE_ROOT):
        self.root = Path(root).resolve()
        self.root.mkdir(parents=True, exist_ok=True)

    @staticmethod
    def _safe_segment(value: str) -> str:
        value = os.path.basename(str(value or "")).strip()
        value = re.sub(r"[^a-zA-Z0-9._-]", "_", value)
        if value in ("", ".", ".."):
            raise ValueError("Invalid storage path component")
        return value

    def _session_dir(self, session_id: str) -> Path:
        safe_session = self._safe_segment(session_id)
        directory = (self.root / safe_session).resolve()

        if self.root not in directory.parents:
            raise ValueError("Invalid session storage path")

        return directory

    def _file_path(self, storage_path: str) -> Path:
        parts = Path(str(storage_path).replace("\\", "/")).parts

        if len(parts) != 2:
            raise ValueError("Invalid storage path")

        session_id = self._safe_segment(parts[0])
        filename = self._safe_segment(parts[1])

        path = (self.root / session_id / filename).resolve()

        if self.root not in path.parents:
            raise ValueError("Invalid storage path")

        return path

    @staticmethod
    def _get_mime_type(filename: str) -> str:
        mime_type, _ = mimetypes.guess_type(filename)
        return mime_type or "application/octet-stream"

    def upload_file(
        self,
        session_id: str,
        filename: str,
        content: bytes,
        mime_type: Optional[str] = None,
    ) -> Dict[str, Any]:
        safe_session = self._safe_segment(session_id)
        clean_filename = self._safe_segment(filename)

        directory = self._session_dir(safe_session)
        directory.mkdir(parents=True, exist_ok=True)

        destination = (directory / clean_filename).resolve()

        if directory not in destination.parents:
            raise ValueError("Invalid upload destination")

        try:
            destination.write_bytes(content)
        except OSError:
            logger.exception("Failed to store uploaded file: %s", filename)
            raise

        content_type = mime_type or self._get_mime_type(clean_filename)
        storage_path = f"{safe_session}/{clean_filename}"

        logger.info(
            "Stored %s locally (%s bytes)",
            clean_filename,
            len(content),
        )

        return {
            "file_path": storage_path,
            "file_name": filename,
            "file_size": len(content),
            "file_type": content_type,
            "storage_url": (
                f"/sessions/{safe_session}/document/download"
            ),
        }

    def get_local_path(self, storage_path: str) -> Path:
        """Resolve a stored relative path and ensure the file exists."""
        path = self._file_path(storage_path)

        if not path.is_file():
            raise FileNotFoundError("Stored document not found")

        return path

    def get_signed_url(
        self,
        storage_path: str,
        expires_in: int = 3600,
    ) -> str:
        """
        Compatibility method for existing API callers.
        Local downloads are served by the backend download endpoint.
        """
        parts = Path(str(storage_path).replace("\\", "/")).parts

        if len(parts) != 2:
            raise ValueError("Invalid storage path")

        session_id = self._safe_segment(parts[0])
        self.get_local_path(storage_path)

        return f"/sessions/{session_id}/document/download"

    def list_session_files(self, session_id: str) -> List[str]:
        directory = self._session_dir(session_id)

        if not directory.is_dir():
            return []

        return [
            f"{self._safe_segment(session_id)}/{item.name}"
            for item in directory.iterdir()
            if item.is_file()
        ]

    def delete_session_files(self, session_id: str) -> int:
        directory = self._session_dir(session_id)

        if not directory.is_dir():
            return 0

        deleted = 0

        for item in directory.iterdir():
            if item.is_file():
                item.unlink()
                deleted += 1

        try:
            directory.rmdir()
        except OSError:
            pass

        logger.info("Deleted %s local files for session %s", deleted, session_id)
        return deleted

    def delete_multiple_sessions_files(self, session_ids: List[str]) -> int:
        return sum(self.delete_session_files(session_id) for session_id in session_ids)


# Global singleton
storage_manager = LocalStorageManager()
