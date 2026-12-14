import copy

import pytest

from atlas_pipeline import basedosdados, curated, sql
from atlas_pipeline.model import Observation


@pytest.fixture(scope="module")
def data():
    return curated.load()


def test_curated_file_is_consistent(data):
    rows = curated.observations(data)
    assert len({row.key for row in rows}) == len(rows)
    basica_2025 = next(r for r in rows if r.key == ("matriculas_basica", "BR", 2025, "total"))
    assert basica_2025.value == 46_018_380


def test_public_plus_private_equals_total(data):
    by_key = {row.key: row.value for row in curated.observations(data)}
    for year in range(2021, 2026):
        total = by_key[("matriculas_basica", "BR", year, "total")]
        parts = by_key[("matriculas_basica", "BR", year, "publica")] + by_key[("matriculas_basica", "BR", year, "privada")]
        assert parts == total


def test_validate_rejects_unknown_references(data):
    broken = copy.deepcopy(data)
    broken["observations"].append({"indicator": "nao_existe", "territory": "BR", "year": 2025, "values": {"total": 1}})
    with pytest.raises(ValueError, match="indicador desconhecido"):
        curated.validate(broken)


def test_validate_rejects_duplicates(data):
    broken = copy.deepcopy(data)
    broken["observations"].append(copy.deepcopy(broken["observations"][0]))
    with pytest.raises(ValueError, match="repetida"):
        curated.validate(broken)


def test_literal_escapes_quotes():
    assert sql.literal("d'água") == "'d''água'"
    assert sql.literal(None) == "null"
    assert sql.literal(5669.79) == "5669.79"


def test_observation_upsert_is_idempotent_sql():
    text = sql.upsert_observations([Observation("ideb", "BR", 2025, "anos_iniciais", 6.3)])
    assert "('ideb', 'BR', 2025, 'anos_iniciais', 6.3, 'oficial', null)" in text
    assert "on conflict (indicator_id, territory_code, year, dimension) do update" in text


def test_observation_rejects_unknown_status():
    with pytest.raises(ValueError):
        Observation("ideb", "BR", 2025, "total", 1, status="chute")


def test_basedosdados_rows_get_a_total_per_uf():
    records = [
        {"uf": "SP", "dimensao": "ead", "matriculas": 10},
        {"uf": "SP", "dimensao": "presencial", "matriculas": 5},
        {"uf": None, "dimensao": "ead", "matriculas": 99},
    ]
    rows = basedosdados.to_observations("matriculas_superior", 2024, records)
    assert {(r.territory, r.dimension, r.value) for r in rows} == {
        ("SP", "ead", 10.0),
        ("SP", "presencial", 5.0),
        ("SP", "total", 15.0),
    }
