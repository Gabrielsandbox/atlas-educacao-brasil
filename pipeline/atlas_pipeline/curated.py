"""Lê data/curated/atlas.json, a fonte única dos números mantidos à mão."""

from __future__ import annotations

import json
from pathlib import Path

from .model import Observation

DEFAULT_PATH = Path(__file__).resolve().parents[2] / "data" / "curated" / "atlas.json"


def load(path: Path = DEFAULT_PATH) -> dict:
    with open(path, encoding="utf-8") as handle:
        data = json.load(handle)
    validate(data)
    return data


def observations(data: dict) -> list[Observation]:
    """Abre cada entrada {values: {dimensao: valor}} em uma linha por dimensão."""
    rows = []
    for entry in data["observations"]:
        for dimension, value in entry["values"].items():
            rows.append(
                Observation(
                    indicator=entry["indicator"],
                    territory=entry["territory"],
                    year=entry["year"],
                    dimension=dimension,
                    value=value,
                    status=entry.get("status", "oficial"),
                    note=entry.get("note"),
                )
            )
    return rows


def validate(data: dict) -> None:
    """Falha cedo quando o arquivo aponta para algo que não existe ou repete uma chave."""
    sources = {source["slug"] for source in data["sources"]}
    territories = {territory["code"] for territory in data["territories"]}
    indicators = {indicator["slug"] for indicator in data["indicators"]}

    for indicator in data["indicators"]:
        if indicator["source"] not in sources:
            raise ValueError(f"{indicator['slug']}: fonte desconhecida {indicator['source']!r}")

    seen: set[tuple] = set()
    for row in observations(data):
        if row.indicator not in indicators:
            raise ValueError(f"indicador desconhecido: {row.indicator!r}")
        if row.territory not in territories:
            raise ValueError(f"território desconhecido: {row.territory!r}")
        if row.key in seen:
            raise ValueError(f"observação repetida: {row.key}")
        seen.add(row.key)
