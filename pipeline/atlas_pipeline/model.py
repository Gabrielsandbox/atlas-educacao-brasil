"""Linhas que o pipeline grava no banco."""

from __future__ import annotations

from dataclasses import dataclass

STATUSES = {"oficial", "aproximado", "estimativa", "reconstrucao"}


@dataclass(frozen=True)
class Observation:
    indicator: str
    territory: str
    year: int
    dimension: str
    value: float
    status: str = "oficial"
    note: str | None = None

    def __post_init__(self) -> None:
        if self.status not in STATUSES:
            raise ValueError(f"status inválido: {self.status!r}")

    @property
    def key(self) -> tuple[str, str, int, str]:
        return (self.indicator, self.territory, self.year, self.dimension)
