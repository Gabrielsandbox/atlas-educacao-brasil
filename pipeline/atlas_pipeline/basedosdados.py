"""Extrai agregados por UF da Base dos Dados (BigQuery) e converte em observações.

Exige o extra `bd`, `gcloud auth application-default login` e a variável
GCP_BILLING_PROJECT. As consultas vieram do protótipo e ainda não foram
conferidas contra o schema atual da Base dos Dados: valide os nomes de tabela
e coluna na primeira execução.
"""

from __future__ import annotations

import os

from .model import Observation

CENSO_SUPERIOR_UF = """
select
  sigla_uf as uf,
  case
    when modalidade_ensino = 'A distância' then 'ead'
    when modalidade_ensino = 'Presencial' then 'presencial'
    else 'outros'
  end as dimensao,
  sum(qt_matriculas) as matriculas
from `basedosdados.br_inep_censo_educacao_superior.curso`
where ano = {year}
group by 1, 2
"""

CENSO_ESCOLAR_UF = """
select
  sigla_uf as uf,
  lower(rede) as dimensao,
  sum(qt_matriculas) as matriculas
from `basedosdados.br_inep_censo_escolar.escola`
where ano = {year}
group by 1, 2
"""

QUERIES = {
    "matriculas_superior": CENSO_SUPERIOR_UF,
    "matriculas_basica": CENSO_ESCOLAR_UF,
}


def to_observations(indicator: str, year: int, records: list[dict]) -> list[Observation]:
    """Converte linhas {uf, dimensao, matriculas} em observações e soma o total por UF."""
    rows: list[Observation] = []
    totals: dict[str, float] = {}
    for record in records:
        uf, dimension, value = record["uf"], record["dimensao"], record["matriculas"]
        if uf is None or value is None:
            continue
        rows.append(Observation(indicator, uf, year, dimension, float(value)))
        totals[uf] = totals.get(uf, 0.0) + float(value)
    rows.extend(Observation(indicator, uf, year, "total", total) for uf, total in sorted(totals.items()))
    return rows


def extract(year: int) -> list[Observation]:
    billing_project = os.environ.get("GCP_BILLING_PROJECT")
    if not billing_project:
        raise SystemExit("Defina GCP_BILLING_PROJECT com o projeto GCP que paga as consultas.")
    try:
        import basedosdados as bd
    except ImportError as error:
        raise SystemExit('Instale o extra da Base dos Dados: pip install -e ".[bd]"') from error

    rows: list[Observation] = []
    for indicator, query in QUERIES.items():
        frame = bd.read_sql(query.format(year=int(year)), billing_project_id=billing_project)
        rows.extend(to_observations(indicator, year, frame.to_dict("records")))
    return rows
