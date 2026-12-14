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


# --- escolas ---------------------------------------------------------------


def test_nome_legivel_keeps_acronyms_and_lowers_prepositions():
    from atlas_pipeline.escolas import nome_legivel

    assert nome_legivel("EMEF PROFESSORA MARIA DA SILVA") == "EMEF Professora Maria da Silva"
    assert nome_legivel("COLEGIO SANTA MARIA II") == "Colegio Santa Maria II"
    assert nome_legivel("ESCOLA ESTADUAL DR JOAO XXIII") == "Escola Estadual DR Joao XXIII"
    assert nome_legivel("CENTRO DE ENSINO PRE-ESCOLAR 12 DE OUTUBRO") == "Centro de Ensino Pre-Escolar 12 de Outubro"


def test_coordenada_rejects_points_outside_brazil():
    from atlas_pipeline.escolas import _coordenada

    assert _coordenada("-8,28312", "-35,97001") == (-8.28312, -35.97001)
    assert _coordenada("48.85", "2.35") is None
    assert _coordenada("", " ") is None


def test_municipios_sums_schools_and_keeps_population():
    from atlas_pipeline.escolas import municipios

    escola = {"mun": "1", "uf": "PE", "municipio": "A", "mat": 10, "inf": 4, "fund": 6, "med": 0, "prof": 0, "eja": 0, "integral": 2, "rede": 4}
    publica = {**escola, "mat": 30, "inf": 0, "fund": 30, "integral": 0, "rede": 3}
    nova = {**escola, "mun": "9", "municipio": "Cidade Nova", "rede": 2}
    atuais = [{"id": "1", "uf": "PE", "nome": "A", "p04": 5, "p59": 6, "p1014": 7, "p1517": 8, "mat": 0}, {"id": "2", "uf": "PE", "nome": "Sem escola", "p04": 1, "p59": 1, "p1014": 1, "p1517": 1}]
    saida = municipios([escola, publica, nova], atuais)
    assert [linha["id"] for linha in saida] == ["1", "2", "9"]
    assert saida[0] | {"nome": "A"} == {"id": "1", "uf": "PE", "mat": 40, "inf": 4, "fund": 36, "med": 0, "prof": 0, "eja": 0, "pub": 30, "priv": 10, "esc": 2, "integral": 2, "nome": "A", "p04": 5, "p59": 6, "p1014": 7, "p1517": 8}
    assert saida[1]["mat"] == 0 and saida[1]["p04"] == 1
    assert saida[2]["nome"] == "Cidade Nova" and saida[2]["p04"] is None and saida[2]["pub"] == 10
