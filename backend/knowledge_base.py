from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path
from typing import Optional

from backend.schemas import OfficialSource, SchemeInfo

KB_PATH = Path(__file__).parent / "knowledge" / "schemes.json"


@lru_cache(maxsize=1)
def _load_raw_kb() -> dict:
    with KB_PATH.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def get_all_sources_map() -> dict[str, OfficialSource]:
    data = _load_raw_kb()
    return {
        item["id"]: OfficialSource(**item)
        for item in data.get("sources", [])
    }


def list_schemes() -> list[SchemeInfo]:
    data = _load_raw_kb()
    sources_map = get_all_sources_map()
    result: list[SchemeInfo] = []
    for scheme in data.get("schemes", []):
        matched = [
            sources_map[sid]
            for sid in scheme.get("source_ids", [])
            if sid in sources_map
        ]
        result.append(
            SchemeInfo(
                id=scheme["id"],
                name=scheme["name"],
                portal=scheme["portal"],
                official_sources=matched,
            )
        )
    return result


def get_verified_sources_by_ids(source_ids: list[str], scheme_id: Optional[str] = None) -> list[OfficialSource]:
    """Return ONLY verified OfficialSource records present in schemes.json."""
    sources_map = get_all_sources_map()
    selected: list[OfficialSource] = []
    seen: set[str] = set()

    for sid in source_ids:
        if sid in sources_map and sid not in seen:
            selected.append(sources_map[sid])
            seen.add(sid)

    if not selected and scheme_id:
        for scheme in list_schemes():
            if scheme.id == scheme_id:
                selected.extend(scheme.official_sources[:2])
                break

    return selected


def build_grounding_context(scheme_id: Optional[str] = None) -> str:
    """Format verified knowledge base rules and source IDs for the system prompt."""
    data = _load_raw_kb()
    sources_map = get_all_sources_map()

    lines: list[str] = ["VERIFIED GOVERNMENT SOURCES (cite ONLY by exact id):"]
    allowed_ids: list[str] = []
    if scheme_id:
        for scheme in data.get("schemes", []):
            if scheme["id"] == scheme_id:
                allowed_ids = scheme.get("source_ids", [])
                break

    if not allowed_ids:
        allowed_ids = list(sources_map.keys())

    for sid in allowed_ids:
        src = sources_map.get(sid)
        if not src:
            continue
        lines.append(
            f"- id={src.id} | portal={src.portal} | url={src.url} | "
            f"verified={src.last_verified} | summary={src.summary}"
        )

    lines.append("\nVERIFIED RECOVERY WORKFLOW PATHWAYS:")
    for key, info in data.get("recovery_pathways", {}).items():
        lines.append(f"- pathway={key} | label={info['label']}")
        for step in info.get("steps", []):
            lines.append(f"  * {step}")

    return "\n".join(lines)
