from __future__ import annotations

from pathlib import Path
from typing import Any, Dict


def write_text_debug(path: Path, data: Dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    lines = [f"{k}: {v}\n" for k, v in data.items()]
    path.write_text("".join(lines), encoding="utf-8")
