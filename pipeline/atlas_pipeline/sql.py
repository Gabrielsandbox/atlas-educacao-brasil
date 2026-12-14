"""Gera SQL idempotente (upsert) e, se pedido, aplica no banco.

O SQL é o formato de troca: o mesmo texto serve para `supabase/seed.sql`,
para o SQL Editor e para a aplicação direta com psycopg.
"""

from __future__ import annotations

import os
from collections.abc import Iterable, Sequence

from .model import Observation


def literal(value: object) -> str:
    if value is None:
        return "null"
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, (int, float)):
        return repr(value)
    return "'" + str(value).replace("'", "''") + "'"


def _values(rows: Iterable[Sequence[object]]) -> str:
    return ",\n".join("  (" + ", ".join(literal(cell) for cell in row) + ")" for row in rows)


def upsert_sources(sources: list[dict]) -> str:
    columns = ["slug", "name", "publisher", "segment", "kind", "url", "coverage", "format", "update_frequency", "notes"]
    updates = ", ".join(f"{column} = excluded.{column}" for column in columns[1:])
    rows = [[source.get(column) for column in columns] for source in sources]
    return (
        f"insert into public.data_sources ({', '.join(columns)}) values\n{_values(rows)}\n"
        f"on conflict (slug) do update set {updates};"
    )


def upsert_feed_sources(sources: list[dict]) -> str:
    columns = ["slug", "name", "feed_url", "site_url"]
    updates = ", ".join(f"{column} = excluded.{column}" for column in columns[1:])
    rows = [[source.get(column) for column in columns] for source in sources]
    return (
        f"insert into public.feed_sources ({', '.join(columns)}) values\n{_values(rows)}\n"
        f"on conflict (slug) do update set {updates};"
    )


def upsert_territories(territories: list[dict]) -> str:
    columns = ["code", "name", "kind", "region"]
    rows = [[territory.get(column) for column in columns] for territory in territories]
    return (
        f"insert into public.territories ({', '.join(columns)}) values\n{_values(rows)}\n"
        "on conflict (code) do update set name = excluded.name, kind = excluded.kind, region = excluded.region;"
    )


def upsert_indicators(indicators: list[dict]) -> str:
    rows = [
        [item["slug"], item["name"], item["segment"], item["unit"], item.get("description"), item["source"]]
        for item in indicators
    ]
    return (
        "insert into public.indicators (slug, name, segment, unit, description, source_id)\n"
        "select v.slug, v.name, v.segment, v.unit, v.description, s.id\n"
        f"from (values\n{_values(rows)}\n) as v (slug, name, segment, unit, description, source_slug)\n"
        "join public.data_sources s on s.slug = v.source_slug\n"
        "on conflict (slug) do update set name = excluded.name, segment = excluded.segment, "
        "unit = excluded.unit, description = excluded.description, source_id = excluded.source_id;"
    )


def upsert_observations(observations: list[Observation]) -> str:
    rows = [
        [row.indicator, row.territory, row.year, row.dimension, row.value, row.status, row.note]
        for row in observations
    ]
    return (
        "insert into public.observations (indicator_id, territory_code, year, dimension, value, status, note)\n"
        "select i.id, v.territory, v.year::smallint, v.dimension, v.value::numeric, v.status, v.note::text\n"
        f"from (values\n{_values(rows)}\n) as v (indicator, territory, year, dimension, value, status, note)\n"
        "join public.indicators i on i.slug = v.indicator\n"
        "on conflict (indicator_id, territory_code, year, dimension) do update set "
        "value = excluded.value, status = excluded.status, note = excluded.note, updated_at = now();"
    )


def script(statements: list[str], header: str) -> str:
    body = "\n\n".join(statements)
    return f"-- {header}\n-- Gerado por atlas_pipeline. Não edite à mão: rode o pipeline de novo.\n\nbegin;\n\n{body}\n\ncommit;\n"


def apply(sql_text: str) -> None:
    """Executa o script no banco apontado por DATABASE_URL."""
    url = os.environ.get("DATABASE_URL")
    if not url:
        raise SystemExit("Defina DATABASE_URL com a connection string do Postgres do Supabase.")
    try:
        import psycopg
    except ImportError as error:
        raise SystemExit('Instale o extra de banco: pip install -e ".[db]"') from error
    with psycopg.connect(url, autocommit=True) as connection:
        connection.execute(sql_text)
